import { ref, reactive, computed, nextTick } from 'vue'
import { mockProducts, scene2Products, SKILL_CONFIG, createEmptyFormData } from '../data/mockData.js'

let messageId = 0

export function useAppState() {
  const mode = ref('full')
  const products = ref([])
  const currentProductId = ref(null)
  const isModified = ref(false)
  const auditStatus = ref('pending')
  const currentSkill = ref(null)
  const auditPassed = ref(false)

  const messages = ref([
    {
      id: messageId++,
      role: 'ai',
      html: true,
      content: '',
      welcome: true,
    },
  ])

  const chatInput = ref('')
  const showProductPanel = ref(false)
  const showAuditPanel = ref(false)
  const showSubmitModal = ref(false)
  const toastMessage = ref('')
  const toastVisible = ref(false)

  const activeTab = ref('base')
  const showProductListView = ref(false)
  const formData = reactive(createEmptyFormData())
  const modifiedFields = ref(new Set())

  const auditContentHtml = ref('')
  const auditLoading = ref(false)

  const fileInputRef = ref(null)
  const messagesEndRef = ref(null)

  const currentProduct = computed(() =>
    products.value.find((p) => p.id === currentProductId.value) ?? null,
  )

  const inputPlaceholder = computed(() => {
    if (currentSkill.value && SKILL_CONFIG[currentSkill.value]) {
      return SKILL_CONFIG[currentSkill.value].placeholder
    }
    return '输入商品名称进行模糊查询...'
  })

  function scrollMessages() {
    nextTick(() => {
      messagesEndRef.value?.scrollIntoView({ behavior: 'smooth' })
    })
  }

  function addUserMessage(text) {
    messages.value.push({ id: messageId++, role: 'user', content: text })
    scrollMessages()
  }

  function addAIMessage(content, options = {}) {
    const msg = { id: messageId++, role: 'ai', content, html: options.html !== false, loading: options.loading }
    messages.value.push(msg)
    scrollMessages()
    return msg
  }

  function removeMessage(msg) {
    const i = messages.value.findIndex((m) => m.id === msg.id)
    if (i >= 0) messages.value.splice(i, 1)
  }

  function showToast(message) {
    toastMessage.value = message
    toastVisible.value = true
    setTimeout(() => {
      toastVisible.value = false
    }, 2000)
  }

  function switchToSplitMode() {
    mode.value = 'split'
  }

  function setSkill(type) {
    currentSkill.value = type
  }

  function removeSkill() {
    currentSkill.value = null
  }

  function syncFormFromProduct(product) {
    const data = product?.data || createEmptyFormData()
    Object.assign(formData, { ...createEmptyFormData(), ...data })
    modifiedFields.value = new Set()
    isModified.value = false
    auditStatus.value = product?.auditStatus || 'pending'
  }

  function markFieldModified(field) {
    modifiedFields.value = new Set([...modifiedFields.value, field])
    isModified.value = true
  }

  function selectProduct(id) {
    const product = products.value.find((p) => p.id === id)
    if (!product) return
    currentProductId.value = id
    syncFormFromProduct(product)
  }

  function saveFormToCurrentProduct() {
    const product = currentProduct.value
    if (!product) return
    product.data = JSON.parse(JSON.stringify(formData))
    product.name = formData.prodPrcName || product.name
  }

  function updateFormWithProduct(product) {
    if (!product) return
    currentProductId.value = product.id
    syncFormFromProduct(product)
  }

  function handleCardClick(type) {
    setSkill(type)
    const loading = addAIMessage('<i class="fa-solid fa-spinner fa-spin"></i> 正在准备...', { loading: true })
    setTimeout(() => {
      removeMessage(loading)
      if (type === 'query') {
        addAIMessage(
          `<i class="fa-solid fa-wand-magic-sparkles"></i> <strong>好的，让我帮您查询历史商品，您可以快速复制配置。</strong><br><br>
          <span class="msg-hint">您可以在下方输入框输入商品名称、编码或关键词，然后点击发送</span>`,
        )
      } else if (type === 'file') {
        addAIMessage(
          `<i class="fa-solid fa-file-import"></i> <strong>好的，让我帮您导入 AI 方案文档。</strong><br><br>
          <span class="msg-hint">点击附件按钮上传 .docx、.pdf、.xlsx、.doc 格式文档</span>`,
        )
      } else {
        addAIMessage(
          `<i class="fa-solid fa-comments"></i> <strong>对话式配置已就绪。</strong><br><br>
          <span class="msg-hint">例如：「我要一个大学生套餐，月费50元左右」</span>`,
        )
      }
    }, 500)
  }

  function simulateQuery(keyword) {
    addAIMessage(`<i class="fa-solid fa-search"></i> 正在搜索「<strong>${keyword}</strong>」...`)
    setTimeout(() => {
      addAIMessage(`<i class="fa-solid fa-database"></i> 检索到 <strong>2</strong> 个相关商品：`, {
        html: true,
      })
      setTimeout(() => {
        messages.value.push({
          id: messageId++,
          role: 'ai',
          type: 'query-results',
          products: mockProducts,
        })
        scrollMessages()
      }, 800)
    }, 1200)
  }

  function prepareProduct(index) {
    const product = mockProducts[index]
    const loading = addAIMessage(
      `<i class="fa-solid fa-spinner fa-spin"></i> 正在准备「${product.name}」...`,
      { loading: true },
    )
    setTimeout(() => {
      removeMessage(loading)
      const newProduct = {
        id: 'P' + Date.now(),
        name: product.name,
        code: 'NEW' + Date.now(),
        desc: product.desc,
        template: product.template,
        status: 'draft',
        auditStatus: 'pending',
        data: JSON.parse(JSON.stringify(product.data)),
      }
      products.value.push(newProduct)
      switchToSplitMode()
      updateFormWithProduct(newProduct)
      showProductPanel.value = false
      addAIMessage(
        `<i class="fa-solid fa-check-circle" style="color:var(--success)"></i> 已将「${product.name}」加入配置列表`,
      )
      showToast('商品已准备完成')
    }, 1000)
  }

  function handleFileUpload(file) {
    if (!file) return
    addUserMessage(`上传了文件：${file.name}`)
    const loading = addAIMessage(`<i class="fa-solid fa-spinner fa-spin"></i> 正在接收「${file.name}」...`, {
      loading: true,
    })
    setTimeout(() => {
      removeMessage(loading)
      addAIMessage(`<i class="fa-solid fa-file-check"></i> 文件接收成功，正在解析...`)
      setTimeout(() => {
        addAIMessage(`<i class="fa-solid fa-brain"></i> <strong>AI 正在分析文档...</strong>`)
        setTimeout(() => {
          addAIMessage(`<i class="fa-solid fa-check-circle" style="color:var(--success)"></i> 解析完成，已添加 3 个商品`)
          switchToSplitMode()
          scene2Products.forEach((p) => products.value.push({ ...p }))
          updateFormWithProduct(scene2Products[0])
          showProductPanel.value = true
        }, 2000)
      }, 2000)
    }, 1500)
  }

  function sendMessage() {
    const text = chatInput.value.trim()
    if (!text) return
    addUserMessage(text)
    chatInput.value = ''

    if (currentSkill.value === 'query') {
      removeSkill()
      simulateQuery(text)
      return
    }

    if (text.includes('查询') || text.includes('智查')) {
      const keyword = text.replace(/查询|智查/g, '').trim() || '动感地带'
      simulateQuery(keyword)
      return
    }

    const loading = addAIMessage(`<i class="fa-solid fa-brain"></i> <strong>正在分析您的需求...</strong>`, {
      loading: true,
    })
    setTimeout(() => {
      removeMessage(loading)
      if (text.includes('大学生') || text.includes('校园')) {
        addAIMessage(`<i class="fa-solid fa-check-circle" style="color:var(--success)"></i> 已匹配校园套餐模板`)
        setTimeout(() => {
          const newProduct = {
            id: 'P' + Date.now(),
            name: '5G-A校园卡49元G（大学生专享）',
            desc: '月费49元 | 15G流量 | 200分钟语音 | 合约36个月',
            template: 'personMainPrc',
            status: 'draft',
            auditStatus: 'pending',
            data: {
              ...createEmptyFormData(),
              workOrderId: 'WO' + Date.now(),
              prodPrcName: '5G-A校园卡49元G（大学生专享）',
              effDate: new Date().toISOString().split('T')[0],
              prcMonthFee: '49元/月',
              containResource: '15G流量+200分钟语音',
              chargeStandard: '0.29元/MB',
              limitCondition: '仅限四川在校大学生办理',
              monthlyFee: '49.00',
              flowAmount: '15',
              voiceAmount: '200',
              smsAmount: '20',
              sysNoteNow: '恭喜您成功办理5G-A校园卡49元G套餐，月费49元。',
            },
          }
          products.value.push(newProduct)
          switchToSplitMode()
          updateFormWithProduct(newProduct)
          showProductPanel.value = true
          addAIMessage(`<i class="fa-solid fa-check-circle" style="color:var(--success)"></i> 配置已生成，请在右侧编辑`)
        }, 1500)
      } else {
        addAIMessage(
          `<i class="fa-solid fa-circle-info"></i> 请补充套餐名称、月费、流量等细节`,
        )
      }
    }, 2000)
  }

  function copyProduct(id) {
    const product = products.value.find((p) => p.id === id)
    if (!product) return
    products.value.push({
      id: 'P' + Date.now(),
      name: product.name + ' (副本)',
      desc: product.desc,
      template: product.template,
      status: 'draft',
      auditStatus: 'pending',
      data: JSON.parse(JSON.stringify(product.data)),
    })
    showToast('商品复制成功')
  }

  function deleteProduct(id) {
    const product = products.value.find((p) => p.id === id)
    if (!product || !confirm(`确定要删除「${product.name}」吗？`)) return
    products.value = products.value.filter((p) => p.id !== id)
    if (currentProductId.value === id) {
      const first = products.value[0]
      currentProductId.value = first?.id ?? null
      if (first) syncFormFromProduct(first)
    }
    showToast('商品删除成功')
  }

  function showProductEditor(id) {
    selectProduct(id)
    showProductPanel.value = false
    showProductListView.value = false
    switchToSplitMode()
    showToast(`正在编辑：${products.value.find((p) => p.id === id)?.name}`)
  }

  function saveDraft() {
    saveFormToCurrentProduct()
    const product = currentProduct.value
    if (product) {
      product.status = 'draft'
      product.auditStatus = 'pending'
    }
    isModified.value = false
    modifiedFields.value = new Set()
    showToast('草稿保存成功')
  }

  function runAudit() {
    showAuditPanel.value = true
    auditLoading.value = true
    auditContentHtml.value = `
      <div class="audit-progress">
        <i class="fa-solid fa-spinner fa-spin"></i>
        <p>正在执行智能稽核...</p>
        <div class="loading-dots"><span></span><span></span><span></span></div>
      </div>`
    setTimeout(() => {
      const results = []
      if (!formData.prodPrcName) results.push({ type: 'error', title: '缺少资费名称', desc: '资费名称必填' })
      if (!formData.monthlyFee) results.push({ type: 'error', title: '缺少套餐固定费', desc: '套餐固定费必填' })
      if (!formData.flowAmount) results.push({ type: 'error', title: '缺少流量资源', desc: '流量资源配置必填' })
      if (!formData.smsAmount) results.push({ type: 'error', title: '缺少短信资源', desc: '短信资源配置必填' })
      if (!results.length) {
        results.push({ type: 'success', title: '必填项检查通过', desc: '所有必填字段已填写' })
        results.push({ type: 'success', title: '业务规则校验通过', desc: '配置符合规范' })
      }
      const hasError = results.some((r) => r.type === 'error')
      auditStatus.value = hasError ? 'fail' : 'pass'
      if (currentProduct.value) {
        currentProduct.value.auditStatus = auditStatus.value
        if (!hasError) {
          currentProduct.value.status = 'submitted'
          auditPassed.value = true
        }
      }
      saveFormToCurrentProduct()
      auditContentHtml.value = results
        .map(
          (item) => `
        <div class="audit-item ${item.type}">
          <div class="audit-icon"><i class="fa-solid fa-${item.type === 'error' ? 'xmark' : 'check'}"></i></div>
          <div class="audit-text"><div class="audit-title">${item.title}</div><div class="audit-desc">${item.desc}</div></div>
        </div>`,
        )
        .join('')
      if (!hasError) {
        auditContentHtml.value += `<p class="audit-done">配置提交成功，状态已更新为待审批</p>`
        showToast('配置提交成功！')
      }
      auditLoading.value = false
    }, 2500)
  }

  function hideAuditPanel() {
    showAuditPanel.value = false
    if (auditPassed.value) {
      showProductListView.value = true
      auditPassed.value = false
    }
  }

  function confirmSubmit() {
    showSubmitModal.value = false
    runAudit()
  }

  return {
    mode,
    products,
    currentProductId,
    currentProduct,
    isModified,
    auditStatus,
    currentSkill,
    messages,
    chatInput,
    showProductPanel,
    showAuditPanel,
    showSubmitModal,
    toastMessage,
    toastVisible,
    activeTab,
    showProductListView,
    formData,
    modifiedFields,
    auditContentHtml,
    auditLoading,
    fileInputRef,
    messagesEndRef,
    inputPlaceholder,
    SKILL_CONFIG,
    handleCardClick,
    setSkill,
    removeSkill,
    sendMessage,
    prepareProduct,
    handleFileUpload,
    selectProduct,
    copyProduct,
    deleteProduct,
    showProductEditor,
    markFieldModified,
    saveDraft,
    runAudit,
    hideAuditPanel,
    confirmSubmit,
    showToast,
    switchToSplitMode,
    syncFormFromProduct,
  }
}