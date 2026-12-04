const nodemailer = require("nodemailer");

const escapeHtml = (value = "") =>
  String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

const normalizeRecipients = (recipients = []) => {
  const seen = new Set();
  return (Array.isArray(recipients) ? recipients : [])
    .map((item) => ({
      email: String(item?.email || "").trim().toLowerCase(),
      name: `${item?.firstName || ""} ${item?.lastName || ""}`.trim(),
    }))
    .filter((item) => {
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(item.email);
      if (!valid || seen.has(item.email)) return false;
      seen.add(item.email);
      return true;
    });
};

const assertEmailConfiguration = () => {
  const missing = ["MAIL_HOST", "MAIL_USER", "MAIL_PASS"].filter(
    (key) => !String(process.env[key] || "").trim()
  );
  if (missing.length) {
    throw new Error(`Email configuration is missing: ${missing.join(", ")}`);
  }
};

const getTransporter = () => {
  assertEmailConfiguration();
  const port = Number(process.env.MAIL_PORT || 587);
  const secure = String(process.env.MAIL_SECURE || "").toLowerCase() === "true" || port === 465;

  return nodemailer.createTransport({
    host: process.env.MAIL_HOST,
    port,
    secure,
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000,
  });
};

const getAppUrl = () => String(process.env.FRONTEND_URL || "").trim().replace(/\/+$/, "");

const formatDate = (value) => new Date(value || Date.now()).toLocaleString("th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Bangkok",
});

const formatBytes = (bytes) => {
  const value = Number(bytes || 0);
  if (!value) return "-";
  return value >= 1024 * 1024
    ? `${(value / (1024 * 1024)).toFixed(2)} MB`
    : `${(value / 1024).toFixed(1)} KB`;
};

const sendToRecipients = async (recipients, messageFactory) => {
  const validRecipients = normalizeRecipients(recipients);
  if (!validRecipients.length) {
    throw new Error("No valid email recipients were found for this notification.");
  }

  const transporter = getTransporter();
  const fromAddress = process.env.MAIL_FROM || process.env.MAIL_USER;
  const results = await Promise.allSettled(
    validRecipients.map((recipient) =>
      transporter.sendMail({
        from: `"Senior Project Management System" <${fromAddress}>`,
        to: recipient.email,
        ...messageFactory(recipient),
      })
    )
  );

  const sent = results.filter((result) => result.status === "fulfilled").length;
  const failed = results.length - sent;

  results.forEach((result, index) => {
    if (result.status === "rejected") {
      console.error("[Mailer] Failed to send email:", {
        recipient: validRecipients[index].email,
        code: result.reason?.code || null,
        message: result.reason?.message || String(result.reason),
      });
    } else {
      console.info("[Mailer] Email accepted by SMTP:", {
        recipient: validRecipients[index].email,
        messageId: result.value?.messageId || null,
      });
    }
  });

  if (sent === 0) {
    throw new Error("Email could not be sent to any recipient.");
  }
  return { sent, failed };
};

const buildReviewLink = (projectId, submissionId) => {
  const appUrl = getAppUrl();
  if (!appUrl) return "";
  return `${appUrl}/instructor/evaluate?projectId=${encodeURIComponent(projectId || "")}&submissionId=${encodeURIComponent(submissionId || "")}`;
};

async function sendSubmissionNotificationEmail({
  recipients = [],
  projectName,
  projectNameTH,
  projectNameEN,
  projectType,
  projectPart,
  academicYear,
  semester,
  groupMembers = [],
  fileName,
  fileSize,
  submissionTitle,
  description,
  phaseName,
  submittedAt = new Date(),
  projectId,
  submissionId,
}) {
  const date = formatDate(submittedAt);
  const reviewUrl = buildReviewLink(projectId, submissionId);
  const memberRows = groupMembers.length
    ? groupMembers.map((member) =>
        `<tr>
          <td style="padding:8px;border-bottom:1px solid #e8edf5;">${escapeHtml(member.role)}</td>
          <td style="padding:8px;border-bottom:1px solid #e8edf5;">${escapeHtml(member.name)}</td>
          <td style="padding:8px;border-bottom:1px solid #e8edf5;">${escapeHtml(member.studentId)}</td>
          <td style="padding:8px;border-bottom:1px solid #e8edf5;">${escapeHtml(member.email)}</td>
        </tr>`
      ).join("")
    : `<tr><td colspan="4" style="padding:8px;">No group member details found</td></tr>`;

  const reviewButton = reviewUrl
    ? `<p style="margin:24px 0;"><a href="${escapeHtml(reviewUrl)}" style="display:inline-block;padding:13px 22px;background:#3268d8;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;">Go to Evaluation</a></p>`
    : `<p>Please sign in to the Senior Project Management System and open the Evaluation page.</p>`;

  const plainMembers = groupMembers.map((member) =>
    `- ${member.role}: ${member.name} | Student ID: ${member.studentId} | ${member.email}`
  ).join("\n");

  return sendToRecipients(recipients, () => ({
    subject: `[Senior Project] New Submission: ${phaseName || "Submission"} - ${projectName || "Project"}`,
    text: `A student group has submitted work that requires your review.

Project: ${projectName || "-"}
Project ID: ${projectId || "-"}
Project type: ${projectType || "-"}
Project part: ${projectPart || "-"}
Academic year / semester: ${academicYear || "-"} / ${semester || "-"}

Phase: ${phaseName || "-"}
Submission title: ${submissionTitle || "-"}
PDF: ${fileName || "-"}
File size: ${formatBytes(fileSize)}
Submitted: ${date}
Description: ${description || "-"}

Group members:
${plainMembers || "- No group member details found"}

Please sign in to the Senior Project Management System and open Evaluation.`,
    html: `<!doctype html>
<html lang="en">
<body style="margin:0;padding:28px;background:#f3f6fb;font-family:Arial,sans-serif;color:#172033;">
  <div style="max-width:680px;margin:auto;background:#fff;border-radius:14px;overflow:hidden;border:1px solid #e5eaf2;">
    <div style="padding:24px 30px;background:#243b68;color:#fff;font-weight:bold;">SENIOR PROJECT MANAGEMENT SYSTEM</div>
    <div style="padding:30px;">
      <h2 style="margin-top:0;color:#243b68;">New Submission Requires Evaluation</h2>
      <p>A student group has submitted work that requires your review.</p>
      <div style="padding:18px;background:#f7f9fd;border-radius:10px;line-height:1.65;">
        <p><strong>Project:</strong> ${escapeHtml(projectName || "-")}</p>
        <p><strong>Project ID:</strong> ${escapeHtml(projectId || "-")}</p>
        <p><strong>Project type:</strong> ${escapeHtml(projectType || "-")}</p>
        <p><strong>Project part:</strong> ${escapeHtml(projectPart || "-")}</p>
        <p><strong>Academic year / semester:</strong> ${escapeHtml(academicYear || "-")} / ${escapeHtml(semester || "-")}</p>
        <p><strong>Phase:</strong> ${escapeHtml(phaseName || "-")}</p>
        <p><strong>Submission title:</strong> ${escapeHtml(submissionTitle || "-")}</p>
        <p><strong>PDF:</strong> ${escapeHtml(fileName || "-")}</p>
        <p><strong>File size:</strong> ${escapeHtml(formatBytes(fileSize))}</p>
        <p><strong>Submitted:</strong> ${escapeHtml(date)}</p>
        <p><strong>Description:</strong> ${escapeHtml(description || "-")}</p>
      </div>
      <h3 style="color:#243b68;margin-top:26px;">Group Members</h3>
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:13px;text-align:left;">
          <thead><tr style="background:#eef3fb;">
            <th style="padding:8px;">Role</th><th style="padding:8px;">Name</th><th style="padding:8px;">Student ID</th><th style="padding:8px;">Email</th>
          </tr></thead>
          <tbody>${memberRows}</tbody>
        </table>
      </div>
      ${reviewButton}
      <p style="font-size:12px;color:#8491a5;">This is an automated notification. Please do not reply.</p>
    </div>
  </div>
</body>
</html>`,
  }));
}

async function sendEvaluationCompletedEmail({
  recipients = [],
  projectName,
  phaseName,
  evaluations = [],
  projectId,
  submissionId,
}) {
  const reviewRows = evaluations.map((item) =>
    `<tr>
      <td style="padding:8px;border-bottom:1px solid #e8edf5;">${escapeHtml(item.evaluatorName || "Evaluator")}</td>
      <td style="padding:8px;border-bottom:1px solid #e8edf5;">${escapeHtml(item.score ?? "-")} / ${escapeHtml(item.maxScore ?? "-")}</td>
      <td style="padding:8px;border-bottom:1px solid #e8edf5;">${escapeHtml(item.feedback || "-")}</td>
    </tr>`
  ).join("");

  const reviewUrl = buildReviewLink(projectId, submissionId);
  return sendToRecipients(recipients, () => ({
    subject: `[Senior Project] Evaluation Completed: ${phaseName || "Submission"}`,
    text: `Your project evaluation has been completed.

Project: ${projectName || "-"}
Phase: ${phaseName || "-"}
${evaluations.map((item) => `${item.evaluatorName}: ${item.score}/${item.maxScore} - ${item.feedback || "-"}`).join("\n")}`,
    html: `<!doctype html><html lang="en"><body style="margin:0;padding:28px;background:#f3f6fb;font-family:Arial,sans-serif;color:#172033;">
      <div style="max-width:640px;margin:auto;background:#fff;border-radius:14px;padding:30px;">
        <h2 style="color:#243b68;">Evaluation Completed</h2>
        <p><strong>Project:</strong> ${escapeHtml(projectName || "-")}</p>
        <p><strong>Phase:</strong> ${escapeHtml(phaseName || "-")}</p>
        <table style="width:100%;border-collapse:collapse;text-align:left;">
          <thead><tr><th style="padding:8px;">Evaluator</th><th style="padding:8px;">Score</th><th style="padding:8px;">Feedback</th></tr></thead>
          <tbody>${reviewRows}</tbody>
        </table>
        ${reviewUrl ? `<p><a href="${escapeHtml(reviewUrl)}">View Evaluation</a></p>` : ""}
      </div>
    </body></html>`,
  }));
}

module.exports = {
  sendSubmissionNotificationEmail,
  sendEvaluationCompletedEmail,
};
