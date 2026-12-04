<template>
  <v-container fluid class="pa-5 pa-md-8" style="min-height:100vh;background:#f3f6fc">
    <div class="d-flex flex-wrap align-center justify-space-between ga-4 mb-6">
      <div class="d-flex align-center ga-3">
        <v-avatar color="blue-lighten-5" size="58"><v-icon icon="mdi-domain" color="primary" size="30" /></v-avatar>
        <div><h1 class="text-h4 font-weight-bold" style="color:#1d3769">Department Management</h1><div class="text-medium-emphasis">Manage university departments and availability</div></div>
      </div>
      <v-btn color="primary" prepend-icon="mdi-plus" @click="openCreate">Add Department</v-btn>
    </div>
    <v-alert v-if="error" type="error" variant="tonal" closable class="mb-4" @click:close="error=''">{{ error }}</v-alert>
    <v-alert v-if="success" type="success" variant="tonal" closable class="mb-4" @click:close="success=''">{{ success }}</v-alert>
    <v-card rounded="xl" elevation="0" class="pa-4" style="border:1px solid #e1e9f4">
      <div class="d-flex flex-wrap align-center justify-space-between ga-3 mb-4">
        <div class="text-h6 font-weight-bold">Departments <v-chip size="small" color="primary" variant="tonal">{{ departments.length }}</v-chip></div>
        <v-btn variant="tonal" color="primary" prepend-icon="mdi-refresh" :loading="loading" @click="load">Refresh</v-btn>
      </div>
      <v-data-table :headers="headers" :items="departments" :loading="loading" item-value="_id">
        <template #item.departmentCode="{item}"><v-chip color="primary" variant="tonal" size="small">{{ item.departmentCode }}</v-chip></template>
        <template #item.isActive="{item}"><v-chip :color="item.isActive?'success':'error'" variant="tonal" size="small">{{ item.isActive?'Active':'Inactive' }}</v-chip></template>
        <template #item.actions="{item}">
          <v-btn icon="mdi-pencil-outline" size="small" variant="text" @click="openEdit(item)" />
          <v-btn :icon="item.isActive?'mdi-toggle-switch':'mdi-toggle-switch-off-outline'" size="small" variant="text" :color="item.isActive?'success':'error'" @click="toggle(item)" />
        </template>
        <template #no-data><div class="pa-8 text-center text-medium-emphasis">No departments yet. Add the first department.</div></template>
      </v-data-table>
      <v-alert type="info" variant="tonal" density="compact" class="mt-3">Majors configured in Academic Program Management are synchronized here. Departments already referenced by users are deactivated instead of deleted, preserving historical records.</v-alert>
    </v-card>
    <v-dialog v-model="dialog" max-width="560">
      <v-card rounded="xl">
        <v-card-title class="pa-5">{{ editingId ? 'Edit Department' : 'Add Department' }}</v-card-title>
        <v-card-text>
          <v-form ref="formRef" @submit.prevent="save">
            <v-text-field v-model="form.departmentCode" label="Department Code" placeholder="CE" :rules="[required]" />
            <v-text-field v-model="form.departmentName" label="Department Name" placeholder="Computer Engineering" :rules="[required]" />
            <v-text-field v-model="form.faculty" label="Faculty / School (optional)" />
            <v-textarea v-model="form.description" label="Description (optional)" rows="2" />
            <div class="d-flex justify-end ga-2"><v-btn variant="text" @click="dialog=false">Cancel</v-btn><v-btn color="primary" type="submit" :loading="saving">Save</v-btn></div>
          </v-form>
        </v-card-text>
      </v-card>
    </v-dialog>
  </v-container>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { departmentAPI } from '@/services/api'
const departments=ref([]), loading=ref(false), saving=ref(false), dialog=ref(false), error=ref(''), success=ref(''), editingId=ref(null), formRef=ref(null)
const form=reactive({departmentCode:'',departmentName:'',faculty:'',description:''})
const headers=[{title:'Department Code',key:'departmentCode'},{title:'Department Name',key:'departmentName'},{title:'Faculty / School',key:'faculty'},{title:'Status',key:'isActive'},{title:'Actions',key:'actions',sortable:false,align:'end'}]
const required=v=>!!String(v??'').trim()||'Required'
async function load(){loading.value=true;error.value='';try{const r=await departmentAPI.getAll();departments.value=r.departments||[]}catch(e){error.value=e.message||'Unable to load departments'}finally{loading.value=false}}
function openCreate(){editingId.value=null;Object.assign(form,{departmentCode:'',departmentName:'',faculty:'',description:''});dialog.value=true}
function openEdit(item){editingId.value=item._id;Object.assign(form,{departmentCode:item.departmentCode,departmentName:item.departmentName,faculty:item.faculty||'',description:item.description||''});dialog.value=true}
async function save(){const v=await formRef.value?.validate();if(v&&!v.valid)return;saving.value=true;error.value='';success.value='';try{if(editingId.value)await departmentAPI.update(editingId.value,{...form});else await departmentAPI.create({...form});dialog.value=false;success.value='Department saved successfully';await load()}catch(e){error.value=e.message||'Unable to save department'}finally{saving.value=false}}
async function toggle(item){error.value='';success.value='';try{await departmentAPI.update(item._id,{isActive:!item.isActive});success.value=`${item.departmentName} ${item.isActive?'deactivated':'activated'}`;await load()}catch(e){error.value=e.message||'Unable to update department'}}
onMounted(load)
</script>
