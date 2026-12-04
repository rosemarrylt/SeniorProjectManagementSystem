# Senior Project Management System — Remediation Notes

Source: `vuetify-project(20261130-004557).zip` (user-uploaded latest source).

## Changes in this batch

1. **Academic Term / Project Part mapping**
   - Added an admin-selectable Project Part 1 / Part 2 field to Academic Term settings.
   - Existing term records load their saved Project Part; saved term table now displays it.
   - Saving a term now sends `projectPart` to the existing academic-term API.
   - New project creation now requires a valid Project Part configured for the selected academic year and semester. The backend uses the admin-configured value as the source of truth rather than trusting a client-supplied override.

2. **Project edit validation**
   - Replaced the old hardcoded major whitelist with validation against the active admin-managed Degree Program and its active majors.
   - Project Part remains controlled by Academic Term configuration, not by the student project-edit form.

3. **Admin Project Score**
   - Phase list now derives from the selected project's Project Part, including Part 2 Progress 3.
   - If the page is refreshed or opened directly, the project is fetched by the route's `projectId` instead of relying only on `history.state`.

4. **API / file URLs**
   - Centralized API base URL and API origin exports in `src/services/api.js`.
   - Student Submission and Admin Project List now use the shared configured API origin for uploaded-file URLs instead of hardcoded localhost.

5. **Backend compatibility / unused plugin imports**
   - Converted the unused duplicate backend phase helper to CommonJS compatibility exports, matching the backend runtime.
   - Removed unused tsParticles imports/plugin registration from `src/main.js`; those packages were not declared in the project dependencies and no other source usage was found.

## Checks performed

- `node --check` on all backend JavaScript files: passed after the compatibility fix.
- Node syntax parsing of script blocks in all 39 Vue SFC files: 39 checked, 0 failures.
- Original ZIP was not modified.
- `.env` and `.env.*` were not inspected, copied, modified, or included in this output archive.

## Not verified / remaining audit items

- Production Vite build was not run because dependencies are not installed in this extracted source tree. No dependency installation was performed.
- MongoDB-backed integration tests and browser end-to-end tests were not run.
- Submission read endpoints still need a complete object-level authorization pass. Do not treat this batch as a security certification.
- Co-Advisor evaluation requirements were not changed because the intended grading policy needs confirmation against the official rubric.
- Legacy Academic Term records without a Project Part mapping must be configured by an administrator before new projects can be created for those terms. Existing legacy projects retain their current stored Part/null behavior.
- The existing GET submission endpoint still performs legacy evaluation-phase backfill writes; moving that behavior to a migration/job needs a separate compatibility plan.
