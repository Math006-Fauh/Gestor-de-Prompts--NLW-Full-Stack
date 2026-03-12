// Gerencia estados para elementos contenteditable (vazio / não vazio)
;(function () {
  // Objeto que contém as referências principais do HTML por id
  const elements = {
    promptTitle: null, // #prompt-title
    promptContent: null, // #prompt-content
    titleWrapper: null, // #title-wrapper
    contentWrapper: null, // #content-wrapper
    btnOpen: null, // #btn-open
    btnCollapse: null, // #btn-collapse
    sidebar: null, // .sidebar
    app: null, // .app
  }

  // Cacheia os elementos do DOM (chamado na inicialização)
  function cacheElements() {
    elements.promptTitle = document.getElementById("prompt-title")
    elements.promptContent = document.getElementById("prompt-content")
    elements.titleWrapper = document.getElementById("title-wrapper")
    elements.contentWrapper = document.getElementById("content-wrapper")
    elements.btnOpen = document.getElementById("btn-open")
    elements.btnCollapse = document.getElementById("btn-collapse")
    elements.sidebar = document.querySelector(".sidebar")
    elements.app = document.querySelector(".app")
    elements.btnNewPrompt = document.getElementById("btn-new-prompt")
    elements.searchInput = document.getElementById("search")
    elements.promptsList = document.getElementById("prompts-list")
  }

  // Verifica se o conteúdo textual do elemento está vazio
  function isEmptyContent(element) {
    if (!element) return true
    const text = (element.textContent || "").replace(/\u00A0/g, "")
    return text.trim().length === 0
  }

  // Atualiza o wrapper adicionando/removendo a classe `is-empty` dependendo do conteúdo
  function updateEditableWrapperState(element, wrapper) {
    if (!wrapper || !element) return
    // Se o elemento está vazio, mostra placeholder
    const empty = isEmptyContent(element)
    wrapper.classList.toggle("is-empty", empty)
  }

  // Atualiza todos os estados observados
  function updateAllEditableStates() {
    updateEditableWrapperState(elements.promptTitle, elements.titleWrapper)
    updateEditableWrapperState(elements.promptContent, elements.contentWrapper)
  }

  // Anexa listeners de input para atualizar os wrappers em tempo real
  function attachAllEditableHandlers() {
    if (elements.promptTitle) {
      elements.promptTitle.addEventListener("input", function () {
        updateEditableWrapperState(elements.promptTitle, elements.titleWrapper)
      })
      // Atualiza ao perder foco (garante placeholder se apagar tudo)
      elements.promptTitle.addEventListener("blur", function () {
        updateEditableWrapperState(elements.promptTitle, elements.titleWrapper)
      })
    }

    if (elements.promptContent) {
      elements.promptContent.addEventListener("input", function () {
        updateEditableWrapperState(
          elements.promptContent,
          elements.contentWrapper
        )
      })
      elements.promptContent.addEventListener("blur", function () {
        updateEditableWrapperState(
          elements.promptContent,
          elements.contentWrapper
        )
      })
    }
  }

  // --- Sidebar open/close utilities ---
  function isCollapsed() {
    return (
      elements.sidebar &&
      (elements.sidebar.classList.contains("is-collapsed") ||
        elements.sidebar.getAttribute("aria-hidden") === "true")
    )
  }

  function openSidebar() {
    if (!elements.sidebar) return
    elements.sidebar.classList.remove("is-collapsed")
    elements.sidebar.setAttribute("aria-hidden", "false")
    elements.sidebar.style.display = ""
    if (elements.btnOpen) elements.btnOpen.style.display = "none"
    if (elements.btnCollapse) elements.btnCollapse.style.display = "inline-flex"
  }

  function closeSidebar() {
    if (!elements.sidebar) return
    elements.sidebar.classList.add("is-collapsed")
    elements.sidebar.setAttribute("aria-hidden", "true")
    elements.sidebar.style.display = "none"
    if (elements.btnOpen) elements.btnOpen.style.display = "inline-flex"
    if (elements.btnCollapse) elements.btnCollapse.style.display = "none"
  }

  function toggleSidebar() {
    if (isCollapsed()) openSidebar()
    else closeSidebar()
  }

  function attachSidebarHandlers() {
    if (elements.btnOpen) {
      elements.btnOpen.addEventListener("click", function (e) {
        e.preventDefault()
        openSidebar()
      })
    }
    if (elements.btnCollapse) {
      elements.btnCollapse.addEventListener("click", function (e) {
        e.preventDefault()
        closeSidebar()
      })
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" || e.key === "Esc") {
        if (!isCollapsed()) closeSidebar()
      }
    })
    // New prompt button
    if (elements.btnNewPrompt && elements.promptsList) {
      elements.btnNewPrompt.addEventListener("click", function (e) {
        e.preventDefault()
        const newItem = createPromptItem("Novo prompt")
        elements.promptsList.appendChild(newItem)
        // focus to allow editing title inline
        const editable = newItem.querySelector("[contenteditable]")
        if (editable) {
          editable.focus()
          // put caret at end
          const range = document.createRange()
          range.selectNodeContents(editable)
          range.collapse(false)
          const sel = window.getSelection()
          sel.removeAllRanges()
          sel.addRange(range)
        }
      })
    }
    // Search input: filter list as user types
    if (elements.searchInput && elements.promptsList) {
      elements.searchInput.addEventListener("input", function (e) {
        const q = (e.target.value || "").toLowerCase().trim()
        filterPrompts(q)
      })
    }
  }

  // Create a DOM node for a prompt item
  function createPromptItem(title) {
    const item = document.createElement("button")
    item.type = "button"
    item.className = "prompt-item"
    item.setAttribute("role", "listitem")

    const titleEl = document.createElement("div")
    titleEl.className = "prompt-title-small"
    titleEl.contentEditable = true
    titleEl.spellcheck = false
    titleEl.textContent = title || "Prompt sem título"

    item.appendChild(titleEl)

    // allow inline rename without leaving button semantics
    titleEl.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault()
        titleEl.blur()
      }
    })

    return item
  }

  function filterPrompts(query) {
    const items = elements.promptsList
      ? Array.from(elements.promptsList.children)
      : []
    items.forEach((it) => {
      const text = (it.textContent || "").toLowerCase()
      const show = query === "" || text.indexOf(query) !== -1
      it.style.display = show ? "flex" : "none"
    })
  }

  function init() {
    cacheElements()
    attachAllEditableHandlers()
    attachSidebarHandlers()
    updateAllEditableStates()

    // Garante estado inicial dos botões e sidebar
    if (elements.sidebar) {
      const collapsed = isCollapsed()
      if (collapsed) {
        if (elements.btnOpen) elements.btnOpen.style.display = "inline-flex"
        if (elements.btnCollapse) elements.btnCollapse.style.display = "none"
        elements.sidebar.style.display = "none"
      } else {
        if (elements.btnOpen) elements.btnOpen.style.display = "none"
        if (elements.btnCollapse)
          elements.btnCollapse.style.display = "inline-flex"
        elements.sidebar.style.display = ""
      }
    }
    // Atualiza placeholders logo após inicialização
    updateAllEditableStates()
  }

  // Execute quando o DOM estiver pronto
  document.addEventListener("DOMContentLoaded", init)

  // Expor utilitários para depuração se necessário
  window.NLW = window.NLW || {}
  window.NLW.editable = {
    elements,
    updateEditableWrapperState,
    updateAllEditableStates,
    attachAllEditableHandlers,
    init,
    openSidebar,
    closeSidebar,
    toggleSidebar,
  }
})()
