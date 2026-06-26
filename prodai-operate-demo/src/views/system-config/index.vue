<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useConfigStore } from '@/stores/config'
import type { AlertThreshold, DataCaliber, RiskRuleConfig, RoleConfig } from '@/types'
import PageHeader from '@/components/PageHeader.vue'

const route = useRoute()
const configStore = useConfigStore()
const tab = ref('caliber')

const menuTree = [
  { key: 'dashboard', label: '智能运营驾驶舱' },
  { key: 'market', label: '市场智能分析' },
  { key: 'initiation', label: '产品立项' },
  { key: 'monitor', label: '运营监控' },
  { key: 'audit', label: '风控稽核' },
  { key: 'ontology', label: '知识图谱' },
  { key: 'config', label: '系统配置' },
]

const caliberForm = ref<Partial<DataCaliber>>({})
const caliberDialog = ref(false)
const thresholdForm = ref<Partial<AlertThreshold>>({})
const thresholdDialog = ref(false)
const riskForm = ref<Partial<RiskRuleConfig>>({})
const riskDialog = ref(false)
const roleForm = ref<Partial<RoleConfig>>({ menuKeys: [] })
const roleDialog = ref(false)

function saveAll() {
  configStore.save()
  ElMessage.success('配置保存成功')
}

function openCaliber(row?: DataCaliber) {
  caliberForm.value = row ? { ...row } : { id: `CAL-${Date.now()}`, enabled: false, version: 'v1.0' }
  caliberDialog.value = true
}

function saveCaliber() {
  const f = caliberForm.value as DataCaliber
  if (!f.name) {
    ElMessage.warning('请填写口径名称')
    return
  }
  const list = configStore.state.calibers
  const idx = list.findIndex((c) => c.id === f.id)
  if (f.enabled) {
    list.forEach((c) => {
      c.enabled = c.id === f.id
    })
  }
  if (idx >= 0) list[idx] = { ...list[idx], ...f }
  else list.push(f)
  saveAll()
  caliberDialog.value = false
}

function removeCaliber(id: string) {
  configStore.state.calibers = configStore.state.calibers.filter((c) => c.id !== id)
  saveAll()
}

function openThreshold(row?: AlertThreshold) {
  thresholdForm.value = row ? { ...row } : { id: `TH-${Date.now()}`, operator: '<=', level: 'medium' }
  thresholdDialog.value = true
}

function saveThreshold() {
  const f = thresholdForm.value as AlertThreshold
  if (!f.metricName) {
    ElMessage.warning('请填写指标名称')
    return
  }
  const list = configStore.state.thresholds
  const idx = list.findIndex((t) => t.id === f.id)
  if (idx >= 0) list[idx] = { ...list[idx], ...f }
  else list.push(f)
  saveAll()
  thresholdDialog.value = false
}

function removeThreshold(id: string) {
  configStore.state.thresholds = configStore.state.thresholds.filter((t) => t.id !== id)
  saveAll()
}

function openRisk(row?: RiskRuleConfig) {
  riskForm.value = row ? { ...row } : { id: `RR-${Date.now()}`, enabled: true, level: 'medium' }
  riskDialog.value = true
}

function saveRisk() {
  const f = riskForm.value as RiskRuleConfig
  if (!f.code || !f.name) {
    ElMessage.warning('请填写规则编码与名称')
    return
  }
  const list = configStore.state.riskRules
  const idx = list.findIndex((r) => r.id === f.id)
  if (idx >= 0) list[idx] = { ...list[idx], ...f }
  else list.push(f)
  saveAll()
  riskDialog.value = false
}

function removeRisk(id: string) {
  configStore.state.riskRules = configStore.state.riskRules.filter((r) => r.id !== id)
  saveAll()
}

function openRole(row?: RoleConfig) {
  roleForm.value = row ? { ...row, menuKeys: [...row.menuKeys] } : { id: `ROLE-${Date.now()}`, menuKeys: [] }
  roleDialog.value = true
}

function saveRole() {
  const f = roleForm.value as RoleConfig
  if (!f.name) {
    ElMessage.warning('请填写角色名')
    return
  }
  const list = configStore.state.roles
  const idx = list.findIndex((r) => r.id === f.id)
  if (idx >= 0) list[idx] = { ...list[idx], ...f }
  else list.push(f)
  saveAll()
  roleDialog.value = false
}

function toggleCaliberEnabled(row: DataCaliber) {
  configStore.setEnabledCaliber(row.id)
  ElMessage.success('已切换启用口径')
}

onMounted(() => {
  if (route.query.tab) tab.value = String(route.query.tab)
})
</script>

<template>
  <div class="config-page">
    <PageHeader />

    <div class="card-panel">
      <el-tabs v-model="tab">
        <el-tab-pane label="数据口径" name="caliber">
          <el-button type="primary" size="small" @click="openCaliber()">新增口径</el-button>
          <el-table :data="configStore.calibers" class="mt" size="small">
            <el-table-column prop="name" label="口径名称" />
            <el-table-column prop="version" label="版本" width="80" />
            <el-table-column prop="metricScope" label="指标范围" show-overflow-tooltip />
            <el-table-column prop="definition" label="定义说明" show-overflow-tooltip />
            <el-table-column label="状态" width="88">
              <template #default="{ row }">
                <el-tag :type="row.enabled ? 'success' : 'info'" size="small">
                  {{ row.enabled ? '启用' : '停用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="200">
              <template #default="{ row }">
                <el-button link type="primary" @click="openCaliber(row)">编辑</el-button>
                <el-button link @click="toggleCaliberEnabled(row)">启用</el-button>
                <el-button link type="danger" @click="removeCaliber(row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="告警阈值" name="threshold">
          <el-button type="primary" size="small" @click="openThreshold()">新增阈值</el-button>
          <el-table :data="configStore.thresholds" class="mt" size="small">
            <el-table-column prop="metricCode" label="指标编码" width="120" />
            <el-table-column prop="metricName" label="指标名称" />
            <el-table-column label="条件" width="100">
              <template #default="{ row }">{{ row.operator }} {{ row.threshold }}%</template>
            </el-table-column>
            <el-table-column prop="level" label="告警等级" width="88" />
            <el-table-column label="操作" width="140">
              <template #default="{ row }">
                <el-button link type="primary" @click="openThreshold(row)">编辑</el-button>
                <el-button link type="danger" @click="removeThreshold(row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="风控规则" name="riskRule">
          <el-button type="primary" size="small" @click="openRisk()">新增规则</el-button>
          <el-table :data="configStore.riskRules" class="mt" size="small">
            <el-table-column prop="code" label="规则编码" width="120" />
            <el-table-column prop="name" label="规则名称" />
            <el-table-column prop="conditionDesc" label="触发条件说明" show-overflow-tooltip />
            <el-table-column prop="level" label="风险等级" width="88" />
            <el-table-column prop="actionSuggestion" label="处置建议" show-overflow-tooltip />
            <el-table-column label="启用" width="72">
              <template #default="{ row }">
                <el-switch v-model="row.enabled" @change="saveAll" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="140">
              <template #default="{ row }">
                <el-button link type="primary" @click="openRisk(row)">编辑</el-button>
                <el-button link type="danger" @click="removeRisk(row.id)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="角色权限" name="role">
          <el-button type="primary" size="small" @click="openRole()">新增角色</el-button>
          <el-table :data="configStore.roles" class="mt" size="small">
            <el-table-column prop="name" label="角色" width="140" />
            <el-table-column prop="description" label="描述" />
            <el-table-column label="菜单权限">
              <template #default="{ row }">{{ row.menuKeys.length }} 项</template>
            </el-table-column>
            <el-table-column label="操作" width="100">
              <template #default="{ row }">
                <el-button link type="primary" @click="openRole(row)">编辑</el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </div>

    <el-dialog v-model="caliberDialog" title="数据口径" width="520px" append-to-body>
      <el-form label-width="100px">
        <el-form-item label="名称"><el-input v-model="caliberForm.name" /></el-form-item>
        <el-form-item label="版本"><el-input v-model="caliberForm.version" /></el-form-item>
        <el-form-item label="指标范围"><el-input v-model="caliberForm.metricScope" /></el-form-item>
        <el-form-item label="定义"><el-input v-model="caliberForm.definition" type="textarea" /></el-form-item>
        <el-form-item label="启用"><el-switch v-model="caliberForm.enabled" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="caliberDialog = false">取消</el-button>
        <el-button type="primary" @click="saveCaliber">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="thresholdDialog" title="告警阈值" width="480px" append-to-body>
      <el-form label-width="100px">
        <el-form-item label="指标编码"><el-input v-model="thresholdForm.metricCode" /></el-form-item>
        <el-form-item label="指标名称"><el-input v-model="thresholdForm.metricName" /></el-form-item>
        <el-form-item label="运算符">
          <el-select v-model="thresholdForm.operator" style="width: 100%">
            <el-option label="<=" value="<=" />
            <el-option label=">=" value=">=" />
          </el-select>
        </el-form-item>
        <el-form-item label="阈值(%)"><el-input-number v-model="thresholdForm.threshold" style="width: 100%" /></el-form-item>
        <el-form-item label="等级">
          <el-select v-model="thresholdForm.level" style="width: 100%">
            <el-option label="高" value="high" />
            <el-option label="中" value="medium" />
            <el-option label="低" value="low" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="thresholdDialog = false">取消</el-button>
        <el-button type="primary" @click="saveThreshold">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="riskDialog" title="风控规则" width="520px" append-to-body>
      <el-form label-width="100px">
        <el-form-item label="编码"><el-input v-model="riskForm.code" /></el-form-item>
        <el-form-item label="名称"><el-input v-model="riskForm.name" /></el-form-item>
        <el-form-item label="条件说明"><el-input v-model="riskForm.conditionDesc" type="textarea" /></el-form-item>
        <el-form-item label="风险等级">
          <el-select v-model="riskForm.level" style="width: 100%">
            <el-option label="高" value="high" />
            <el-option label="中" value="medium" />
            <el-option label="低" value="low" />
          </el-select>
        </el-form-item>
        <el-form-item label="处置建议"><el-input v-model="riskForm.actionSuggestion" /></el-form-item>
        <el-form-item label="启用"><el-switch v-model="riskForm.enabled" /></el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="riskDialog = false">取消</el-button>
        <el-button type="primary" @click="saveRisk">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="roleDialog" title="角色权限" width="480px" append-to-body>
      <el-form label-width="80px">
        <el-form-item label="角色"><el-input v-model="roleForm.name" /></el-form-item>
        <el-form-item label="描述"><el-input v-model="roleForm.description" /></el-form-item>
        <el-form-item label="菜单">
          <el-checkbox-group v-model="roleForm.menuKeys">
            <el-checkbox v-for="m in menuTree" :key="m.key" :value="m.key">{{ m.label }}</el-checkbox>
          </el-checkbox-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="roleDialog = false">取消</el-button>
        <el-button type="primary" @click="saveRole">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.mt {
  margin-top: 12px;
}
</style>