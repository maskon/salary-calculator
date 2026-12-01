// error-handler.js — минимальный перехватчик фатальных ошибок
;(function () {
  'use strict'

  const CONFIG = {
    showErrorMessages: true,
    logToConsole: true,
    dedupeWindow: 5000, // не спамить одинаковыми сообщениями чаще раза в 5 сек
  }

  let lastErrorAt = 0
  let lastErrorMessage = ''

  function log(...args) {
    if (CONFIG.logToConsole) console.log('[Error Handler]', ...args)
  }

  function showFatalError(message) {
    if (!CONFIG.showErrorMessages) return

    const now = Date.now()
    if (now - lastErrorAt < CONFIG.dedupeWindow && message === lastErrorMessage) return
    lastErrorAt = now
    lastErrorMessage = message

    document.querySelectorAll('.error-message').forEach(el => el.remove())

    const errorDiv = document.createElement('div')
    errorDiv.className = 'error-message'
    errorDiv.innerHTML = `
      <div class="error-content">
        <span>⚠️ ${message}</span>
        <button class="error-close" aria-label="Закрыть">&times;</button>
      </div>
    `

    errorDiv.querySelector('.error-close').addEventListener('click', () => errorDiv.remove())

    document.body.appendChild(errorDiv)

    setTimeout(() => {
      if (errorDiv.parentNode) {
        errorDiv.style.transition = 'opacity 0.3s ease'
        errorDiv.style.opacity = '0'
        setTimeout(() => errorDiv.remove(), 300)
      }
    }, 6000)
  }

  // Перехватываем ТОЛЬКО фатальные ошибки, не связанные с сетью/расширениями
  window.addEventListener('error', function (e) {
    // Игнорируем ошибки из сторонних скриптов (Метрика, расширения)
    if (e.filename && !e.filename.includes(window.location.host)) {
      return
    }
    // Игнорируем ошибки загрузки ресурсов (img, script)
    if (e.target && e.target !== window) return

    console.error('[Error Handler]', e.error || e.message)
    showFatalError('Произошла ошибка в приложении. Попробуйте перезагрузить страницу.')
  })

  window.addEventListener('unhandledrejection', function (e) {
    console.error('[Error Handler] Unhandled Promise:', e.reason)
    // Не показываем пользователю — большинство rejection'ов не критичны
  })

  log('Обработчик ошибок инициализирован')
})()
