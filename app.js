/**
 * Калькулятор зарплаты САПТ (Рефакторинг v2.0)
 * Учтены замечания по архитектуре, безопасности и доступности.
 */

// ==========================================
// 1. КОНФИГУРАЦИЯ
// ==========================================
const CONFIG = {
  HOURS_IN_SHIFT: 8,
  NIGHT_PERCENT: 40,
  MILK_COMPENSATION: 40,
  WEEKEND_PERCENT: 50,
  TAX_PERCENT: 13,
  HARMFUL_PERCENT: 4,
  MAX_INPUT1: 9999,
  MAX_INPUT_OTHERS: 99,
  MAX_HOLIDAY_HOURS: 999,
  MAX_ADDITIONALLY_HOURS: 999,
  STORAGE_KEY_INPUT1: 'calculator_input1',
  STORAGE_KEY_THEME: 'app_theme',
  MAX_LENGTHS: {
    'input-tariff': 4,
    'input-all-shifts': 2,
    'input-night': 2,
    'input-holiday': 3,
    'input-free': 2,
    'input-holiday-night': 3,
    'input-additionally': 3,
    'input-additionally-night': 3,
  },
}

// ==========================================
// 2. DOM ЭЛЕМЕНТЫ (UI)
// ==========================================
const getElement = id => document.getElementById(id)

const UI = {
  calculator: getElement('calculator'),
  tariff: getElement('input-tariff'),
  allShifts: getElement('input-all-shifts'),
  night: getElement('input-night'),
  holiday: getElement('input-holiday'),
  holidayNight: getElement('input-holiday-night'),
  free: getElement('input-free'),

  checkHoliday: getElement('checkbox-holiday'),
  checkAdditionally: getElement('checkbox-additionally'),
  checkAdvance: getElement('checkbox-advance'),

  holidayWrapper: getElement('holiday-wrapper'),
  blockAdditionally: getElement('input__block__additionally'),
  blockAdditionallyNight: getElement('input__block__additionally__night'),
  addDay: getElement('input-additionally'),
  addNight: getElement('input-additionally-night'),

  submit: getElement('submit'),
  clean: getElement('clean'),
  resultBlock: getElement('block--result'),

  helpWrapper: getElement('help-wrapper'),
  helpBtn: getElement('help-btn'),

  themeToggle: getElement('theme-toggle'),
  metaThemeColor: document.querySelector('meta[name="theme-color"]'),
}

// ==========================================
// 3. УТИЛИТЫ
// ==========================================

// Безопасное хранилище
const storage = {
  get(key) {
    try {
      return localStorage.getItem(key)
    } catch (e) {
      return null
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value)
    } catch (e) {
      console.warn('Ошибка записи в localStorage', e)
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key)
    } catch (e) {}
  },
}

// Форматирование
const capitalizeFirst = str => str.charAt(0).toUpperCase() + str.slice(1)
const formatMoney = amount => {
  const safeAmount = Number(amount) || 0
  return (
    safeAmount.toLocaleString('ru-RU', { minimumFractionDigits: 0, maximumFractionDigits: 2 }) +
    ' ₽'
  )
}
const getInputNumber = input => (input ? Number(input.value) || 0 : 0)

// Тосты
function ensureToast() {
  let toast = document.getElementById('toast')
  if (!toast) {
    toast = document.createElement('div')
    toast.id = 'toast'
    toast.className = 'toast'
    document.body.appendChild(toast)
  }
  return toast
}

function showToast(message, color = '#3d9950', duration = 1800) {
  const toast = ensureToast()
  toast.textContent = message
  toast.style.background = color
  toast.style.whiteSpace = ''
  toast.style.textAlign = ''
  toast.style.maxWidth = ''
  toast.style.width = ''
  void toast.offsetHeight
  toast.classList.add('show')
  clearTimeout(toast._hideTimer)
  toast._hideTimer = setTimeout(() => toast.classList.remove('show'), duration)
}

function showErrorToast(message) {
  const toast = ensureToast()
  toast.textContent = capitalizeFirst(message)
  toast.style.background = 'rgba(200, 40, 40, 0.95)'
  toast.style.whiteSpace = 'normal'
  toast.style.textAlign = 'left'
  toast.style.maxWidth = 'min(420px, calc(100vw - 20px))'
  toast.style.width = window.innerWidth <= 480 ? 'calc(100vw - 20px)' : 'auto'
  void toast.offsetHeight
  toast.classList.add('show')
  clearTimeout(toast._hideTimer)
  toast._hideTimer = setTimeout(() => toast.classList.remove('show'), 3200)
}

function hideToast() {
  const toast = document.getElementById('toast')
  if (toast) toast.classList.remove('show')
}

// Звук и вибрация
let audioCtx = null
let audioUnlocked = false

function unlockAudio() {
  if (audioUnlocked) return
  try {
    if (!audioCtx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext
      if (!AudioCtx) return
      audioCtx = new AudioCtx()
    }
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {})
    audioUnlocked = true
  } catch (e) {}
}

if (UI.calculator) UI.calculator.addEventListener('pointerdown', unlockAudio, { once: true })
document.addEventListener('keydown', unlockAudio, { once: true })

function playErrorSound() {
  try {
    if (!audioCtx) return
    if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {})
    const now = audioCtx.currentTime
    const tones = [
      { freq: 520, start: 0, dur: 0.1 },
      { freq: 380, start: 0.12, dur: 0.14 },
    ]

    tones.forEach(({ freq, start, dur }) => {
      const osc = audioCtx.createOscillator()
      const gain = audioCtx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + start)
      gain.gain.setValueAtTime(0.0001, now + start)
      gain.gain.exponentialRampToValueAtTime(0.18, now + start + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + start + dur)
      osc.connect(gain)
      gain.connect(audioCtx.destination)
      osc.start(now + start)
      osc.stop(now + start + dur + 0.02)
    })
  } catch (e) {}
}

function vibrateError() {
  if (navigator.vibrate) {
    try {
      navigator.vibrate([80, 40, 80])
    } catch (e) {}
  }
}

function triggerError(message) {
  showErrorToast(message)
  playErrorSound()
  vibrateError()
}

// ==========================================
// 4. ТЕМА
// ==========================================
function applyTheme(theme) {
  const html = document.documentElement
  if (theme === 'dark') {
    html.classList.add('dark-theme')
    html.style.colorScheme = 'dark'
    if (UI.themeToggle) UI.themeToggle.textContent = '☀️'
    if (UI.metaThemeColor) UI.metaThemeColor.setAttribute('content', '#121212')
  } else {
    html.classList.remove('dark-theme')
    html.style.colorScheme = 'light'
    if (UI.themeToggle) UI.themeToggle.textContent = '🌙'
    if (UI.metaThemeColor) UI.metaThemeColor.setAttribute('content', '#1668e3')
  }
}

function initTheme() {
  const savedTheme = storage.get(CONFIG.STORAGE_KEY_THEME)

  // Валидация сохраненной темы
  if (savedTheme === 'dark' || savedTheme === 'light') {
    applyTheme(savedTheme)
  } else {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    applyTheme(prefersDark ? 'dark' : 'light')
  }
}

if (UI.themeToggle) {
  UI.themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.classList.contains('dark-theme') // ← html
    const newTheme = isDark ? 'light' : 'dark'
    applyTheme(newTheme)
    storage.set(CONFIG.STORAGE_KEY_THEME, newTheme)
  })
}

// ==========================================
// 5. БИЗНЕС-ЛОГИКА (РАСЧЕТ)
// ==========================================
function calculateValues(inputs) {
  const {
    hourlyRate,
    totalShifts,
    nightShifts,
    holidayDayHours,
    holidayNightHours,
    weekendShifts,
    addDayHours,
    addNightHours,
    isAdvance,
  } = inputs

  const shiftRate = hourlyRate * CONFIG.HOURS_IN_SHIFT
  const dayShifts = totalShifts - nightShifts
  const daySalary = shiftRate * dayShifts

  const nightRate = (shiftRate * CONFIG.NIGHT_PERCENT) / 100
  const nightSalary = (nightRate + shiftRate) * nightShifts

  // --- Сборка доп. часов в смены ---
  let remainingNight = addNightHours
  let remainingDay = addDayHours
  let extraNightShifts = Math.floor(remainingNight / CONFIG.HOURS_IN_SHIFT)
  remainingNight %= CONFIG.HOURS_IN_SHIFT

  if (remainingNight > 0 && remainingDay > 0) {
    const need = CONFIG.HOURS_IN_SHIFT - remainingNight
    const take = Math.min(need, remainingDay)
    remainingDay -= take
    remainingNight += take
    if (remainingNight === CONFIG.HOURS_IN_SHIFT) {
      extraNightShifts += 1
      remainingNight = 0
    }
  }

  let extraDayShifts = Math.floor(remainingDay / CONFIG.HOURS_IN_SHIFT)
  remainingDay %= CONFIG.HOURS_IN_SHIFT

  const paidExtraNightHours =
    addNightHours + (addDayHours - remainingDay - extraDayShifts * CONFIG.HOURS_IN_SHIFT)
  const paidExtraDayHours = addDayHours - (paidExtraNightHours - addNightHours)

  let extraDayPay = paidExtraDayHours * hourlyRate
  let extraNightPay = paidExtraNightHours * hourlyRate * (1 + CONFIG.NIGHT_PERCENT / 100)

  // --- Праздничные часы ---
  let holidayDayPay = holidayDayHours * hourlyRate
  let holidayNightBase = holidayNightHours * hourlyRate
  let holidayNightSurcharge = holidayNightHours * hourlyRate * (CONFIG.NIGHT_PERCENT / 100)
  let holidayNightPay = holidayNightBase + holidayNightSurcharge

  // --- Молоко и Выходные ---
  let milkComp = 0
  let weekendPay = 0

  if (isAdvance) {
    extraDayPay = 0 // удалить, если в авансе учитываем доп смены
    extraNightPay = 0 // удалить, если в авансе учитываем доп смены
    milkComp = 0
    weekendPay = 0
    holidayNightPay = holidayNightBase // В аванс только база праздничных ночных
  } else {
    const totalExtraShifts = extraNightShifts + extraDayShifts
    milkComp = (totalShifts + totalExtraShifts) * CONFIG.MILK_COMPENSATION
    weekendPay = (weekendShifts * shiftRate * CONFIG.WEEKEND_PERCENT) / 100
  }

  // --- Итоговая сумма ---
  const grossTotal =
    daySalary +
    nightSalary +
    milkComp +
    weekendPay +
    holidayDayPay +
    holidayNightPay +
    extraDayPay +
    extraNightPay

  const taxableAmount = grossTotal - milkComp
  const taxAmount = (taxableAmount * CONFIG.TAX_PERCENT) / 100
  const netClean = grossTotal - taxAmount

  // --- Для чека "Оклад" ---
  const totalNightPay = nightRate * nightShifts + extraNightPay
  const holidayNightSurchargeForSalary = isAdvance ? 0 : holidayNightSurcharge

  const baseSalarySum =
    grossTotal - totalNightPay - milkComp - weekendPay - holidayNightSurchargeForSalary
  const harmfulConditions = (baseSalarySum * CONFIG.HARMFUL_PERCENT) / 100
  const salaryWithPercent = baseSalarySum - harmfulConditions

  return {
    grossTotal,
    netClean,
    taxAmount,
    totalNightPay,
    milkComp,
    weekendPay,
    holidayDayPay,
    holidayNightPay,
    harmfulConditions,
    salaryWithPercent,
  }
}

// ==========================================
// 6. UI ЛОГИКА
// ==========================================
const showElement = el => el && el.classList.add('is-visible')
const hideElement = el => el && el.classList.remove('is-visible')

function markError(input) {
  if (!input) return
  input.classList.remove('error')
  void input.offsetHeight
  input.classList.add('error')
}

function clearErrors() {
  ;[
    UI.tariff,
    UI.allShifts,
    UI.night,
    UI.holiday,
    UI.holidayNight,
    UI.free,
    UI.addDay,
    UI.addNight,
  ].forEach(el => {
    if (el) el.classList.remove('error')
  })
}

function validateInputs() {
  const hourlyRate = getInputNumber(UI.tariff)
  const totalShifts = getInputNumber(UI.allShifts)
  const nightShifts = getInputNumber(UI.night)
  const weekendShifts = getInputNumber(UI.free)

  clearErrors()

  if (!hourlyRate || !totalShifts) {
    triggerError('Заполните обязательные поля: тариф и кол-во смен')
    if (!hourlyRate) markError(UI.tariff)
    if (!totalShifts) markError(UI.allShifts)
    return false
  }

  if (nightShifts > totalShifts) {
    triggerError('Ночных смен не может быть больше общего количества')
    markError(UI.night)
    return false
  }

  if (weekendShifts > totalShifts) {
    triggerError('Выходных смен не может быть больше общего количества')
    markError(UI.free)
    return false
  }

  return true
}

// Ограничение длины
Object.entries(CONFIG.MAX_LENGTHS).forEach(([id, len]) => {
  const el = getElement(id)
  if (el) el.setAttribute('maxlength', len)
})

function handleInputFormatting(e) {
  let value = e.target.value
  if (value === '') {
    e.target.value = ''
    return
  }

  value = value.replace(/\D/g, '')
  let numericValue = parseInt(value, 10)
  if (isNaN(numericValue)) {
    e.target.value = ''
    return
  }

  if (e.target.id === 'input-tariff') {
    if (numericValue > CONFIG.MAX_INPUT1) numericValue = CONFIG.MAX_INPUT1
  } else if (['input-holiday', 'input-holiday-night'].includes(e.target.id)) {
    if (numericValue > CONFIG.MAX_HOLIDAY_HOURS) numericValue = CONFIG.MAX_HOLIDAY_HOURS
  } else if (['input-additionally', 'input-additionally-night'].includes(e.target.id)) {
    if (numericValue > CONFIG.MAX_ADDITIONALLY_HOURS) numericValue = CONFIG.MAX_ADDITIONALLY_HOURS
  } else {
    if (numericValue > CONFIG.MAX_INPUT_OTHERS) numericValue = CONFIG.MAX_INPUT_OTHERS
  }

  e.target.value = String(numericValue)
}

// ==========================================
// 7. ИНИЦИАЛИЗАЦИЯ СОБЫТИЙ И СЛУШАТЕЛЕЙ
// ==========================================
function initInputListeners() {
  const inputs = [
    UI.tariff,
    UI.allShifts,
    UI.night,
    UI.holiday,
    UI.holidayNight,
    UI.free,
    UI.addDay,
    UI.addNight,
  ]

  inputs.forEach(input => {
    if (!input) return

    input.addEventListener('input', e => {
      handleInputFormatting(e)
      e.target.classList.remove('error')
      hideToast()
      if (e.target.id === 'input-tariff') saveTariff()
    })

    input.addEventListener('keydown', e => {
      // Разрешаем сочетания с Ctrl, Cmd, Alt (Ctrl+C, Cmd+V, Ctrl+A и т.д.)
      if (e.ctrlKey || e.metaKey || e.altKey) return

      const allowedKeys = [
        'Backspace',
        'Delete',
        'Tab',
        'Escape',
        'Enter',
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'Home',
        'End',
      ]
      if (allowedKeys.includes(e.key)) return

      if (!/^\d$/.test(e.key)) e.preventDefault()
    })

    input.addEventListener('paste', e => {
      const text = (e.clipboardData || window.clipboardData).getData('text')
      if (!/^\d+$/.test(text)) {
        e.preventDefault()
        triggerError('Можно вставлять только цифры')
      }
    })
  })

  if (UI.calculator) {
    UI.calculator.addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.matches('input')) {
        e.preventDefault()
        UI.submit?.click()
      }
    })
  }
}

function initCheckboxes() {
  if (UI.checkHoliday) {
    UI.checkHoliday.addEventListener('change', () => {
      UI.checkHoliday.checked ? showElement(UI.holidayWrapper) : hideElement(UI.holidayWrapper)
    })
  }

  if (UI.checkAdditionally) {
    UI.checkAdditionally.addEventListener('change', () => {
      if (UI.checkAdditionally.checked) {
        showElement(UI.blockAdditionally)
        showElement(UI.blockAdditionallyNight)
      } else {
        hideElement(UI.blockAdditionally)
        hideElement(UI.blockAdditionallyNight)
        closeHelpTooltip()
      }
    })
  }
}

// Восстановление UI
function restoreUIState() {
  if (UI.checkHoliday?.checked) showElement(UI.holidayWrapper)
  if (UI.checkAdditionally?.checked) {
    showElement(UI.blockAdditionally)
    showElement(UI.blockAdditionallyNight)
  }

  const savedTariff = storage.get(CONFIG.STORAGE_KEY_INPUT1)
  if (savedTariff !== null && UI.tariff) {
    const num = Number(savedTariff)
    const isValid = Number.isInteger(num) && num > 0 && num <= CONFIG.MAX_INPUT1
    if (isValid) {
      UI.tariff.value = String(num)
    } else {
      storage.remove(CONFIG.STORAGE_KEY_INPUT1)
    }
  }
}

let saveTimeout = null
function saveTariff() {
  clearTimeout(saveTimeout)
  saveTimeout = setTimeout(() => {
    if (UI.tariff) storage.set(CONFIG.STORAGE_KEY_INPUT1, UI.tariff.value)
  }, 500)
}

// Подсказка (?)
const hasFineHover =
  window.matchMedia('(hover: hover)').matches && window.matchMedia('(pointer: fine)').matches

function openHelpTooltip() {
  if (!UI.helpWrapper || !UI.helpBtn) return
  UI.helpWrapper.classList.add('is-open')
  UI.helpBtn.setAttribute('aria-expanded', 'true')
}

function closeHelpTooltip() {
  if (!UI.helpWrapper || !UI.helpBtn) return
  UI.helpWrapper.classList.remove('is-open')
  UI.helpBtn.setAttribute('aria-expanded', 'false')
}

function initHelpTooltip() {
  if (!UI.helpWrapper || !UI.helpBtn) return

  // Клавиатурная доступность (Tab + Enter)
  UI.helpBtn.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      UI.helpWrapper.classList.contains('is-open') ? closeHelpTooltip() : openHelpTooltip()
    }
  })

  if (hasFineHover) {
    UI.helpWrapper.addEventListener('mouseenter', openHelpTooltip)
    UI.helpWrapper.addEventListener('mouseleave', () => {
      closeHelpTooltip()
      UI.helpBtn.blur()
    })
    UI.helpBtn.addEventListener('click', e => {
      e.preventDefault()
      if (!UI.helpWrapper.classList.contains('is-open')) openHelpTooltip()
    })
  } else {
    let lastPointerToggle = 0
    UI.helpBtn.addEventListener('pointerdown', e => {
      e.preventDefault()
      e.stopPropagation()
      lastPointerToggle = Date.now()
      if (UI.helpWrapper.classList.contains('is-open')) {
        closeHelpTooltip()
        UI.helpBtn.blur()
      } else {
        openHelpTooltip()
      }
    })
    document.addEventListener('click', e => {
      if (Date.now() - lastPointerToggle < 350) return
      if (!UI.helpWrapper.contains(e.target)) {
        closeHelpTooltip()
        UI.helpBtn.blur()
      }
    })
  }
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeHelpTooltip()
  })
}

// ==========================================
// 8. РЕНДЕР
// ==========================================
function renderBlock(results) {
  if (!UI.resultBlock) return

  let additionalBlocks = ''
  if (results.totalNightPay > 0)
    additionalBlocks += `<div class="fl"><img src="img/crescent-moon.svg" alt="night" width="20px"> Ночные: <span class="result-sp">${formatMoney(results.totalNightPay)}</span></div>`
  if (results.weekendPay > 0)
    additionalBlocks += `<div class="fl"><img src="img/money-with-wings.svg" alt="money" width="20px"> Доп. начисления: <span class="result-sp">${formatMoney(results.weekendPay)}</span></div>`
  if (results.holidayDayPay > 0)
    additionalBlocks += `<div class="fl"><img src="img/santa-claus.svg" alt="holiday" width="20px" height="20px"> Праздничные (день): <span class="result-sp">${formatMoney(results.holidayDayPay)}</span></div>`
  if (results.holidayNightPay > 0)
    additionalBlocks += `<div class="fl"><img src="img/zzz.svg" alt="holiday-night" width="20px" height="20px"> Праздничные (ночь): <span class="result-sp">${formatMoney(results.holidayNightPay)}</span></div>`

  UI.resultBlock.innerHTML = `
    <div class="mb">
      <div class="subtitle"><img src="img/money-bag.svg" alt="money-bag" width="22px"><span>Размер зарплаты:</span></div>
      <div class="result-sp-fs"><img src="img/bank.svg" alt="bank" width="28px"><span>${formatMoney(results.netClean)}</span></div>
    </div>
    <div class="fl"><img src="img/chart-increasing.svg" alt="chart-increasing" width="20px"> Начисленная сумма: <span class="result-sp">${formatMoney(results.grossTotal)}</span></div>
    <div class="fl"><img src="img/briefcase.svg" alt="briefcase" width="20px"> Оклад: <span class="result-sp">${formatMoney(results.salaryWithPercent)}</span></div>
    <div class="fl"><img src="img/glass-of-milk.svg" alt="milk" width="20px"> Компенсация молока: <span class="result-sp">${formatMoney(results.milkComp)}</span></div>
    <div class="fl"><img src="img/radioactive.svg" alt="radioactive" width="20px"> Вредные условия: <span class="result-sp">${formatMoney(results.harmfulConditions)}</span></div>
    ${additionalBlocks}
    <div class="fl"><img src="img/receipt.svg" alt="receipt" width="20px"> Сумма налога: <span class="result-sp">${formatMoney(results.taxAmount)}</span></div>
    <button type="button" class="copy-result-btn">Скопировать результат</button>
  `
}

// ==========================================
// 9. КОПИРОВАНИЕ
// ==========================================
function fallbackCopy(text) {
  const textArea = document.createElement('textarea')
  textArea.value = text
  textArea.style.position = 'fixed'
  textArea.style.opacity = '0'
  textArea.style.top = '0'
  textArea.style.left = '0'
  textArea.readOnly = true // Важно для iOS
  document.body.appendChild(textArea)

  textArea.focus()
  textArea.select()
  textArea.setSelectionRange(0, 99999) // Для мобильных устройств

  let success = false
  try {
    success = document.execCommand('copy')
  } catch (e) {
    console.warn('Fallback copy failed', e)
  }
  document.body.removeChild(textArea)
  return success
}

async function handleCopy(btn, text) {
  let success = false
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      success = true
    } else {
      success = fallbackCopy(text)
    }
  } catch (e) {
    success = fallbackCopy(text)
  }

  if (success) {
    const original = btn.textContent
    btn.textContent = '✓ Скопировано'
    setTimeout(() => (btn.textContent = original), 1500)
  } else {
    triggerError('Не удалось скопировать')
  }
}

if (UI.resultBlock) {
  UI.resultBlock.addEventListener('click', e => {
    const btn = e.target.closest('.copy-result-btn')
    if (!btn) return

    const netClean = UI.resultBlock.querySelector('.result-sp-fs span')?.textContent || ''
    const rows = UI.resultBlock.querySelectorAll('.fl .result-sp')
    const grossTotal = rows[0]?.textContent || ''
    const taxAmount = rows[rows.length - 1]?.textContent || ''

    const text = `Зарплата: ${netClean}\nНачислено: ${grossTotal}\nНалог: ${taxAmount}`
    handleCopy(btn, text)
  })
}

// ==========================================
// 10. ОСНОВНАЯ ЛОГИКА И ОЧИСТКА
// ==========================================
function calculateSalary() {
  if (!validateInputs()) return false

  const isAdvance = UI.checkAdvance?.checked || false
  const checkHoliday = UI.checkHoliday?.checked || false
  const checkAdditionally = UI.checkAdditionally?.checked || false

  // Игнорируем скрытые значения, если чекбоксы выключены
  const calcInputs = {
    hourlyRate: getInputNumber(UI.tariff),
    totalShifts: getInputNumber(UI.allShifts),
    nightShifts: getInputNumber(UI.night),
    weekendShifts: getInputNumber(UI.free),
    holidayDayHours: checkHoliday ? getInputNumber(UI.holiday) : 0,
    holidayNightHours: checkHoliday ? getInputNumber(UI.holidayNight) : 0,
    addDayHours: checkAdditionally ? getInputNumber(UI.addDay) : 0,
    addNightHours: checkAdditionally ? getInputNumber(UI.addNight) : 0,
    isAdvance,
  }

  const calcResults = calculateValues(calcInputs)
  renderBlock(calcResults)
  return true
}

function clearAll() {
  hideElement(UI.resultBlock)
  clearErrors()
  hideToast()

  // Сброс отложенного сохранения
  clearTimeout(saveTimeout)
  saveTimeout = null

  const inputs = [
    UI.tariff,
    UI.allShifts,
    UI.night,
    UI.holiday,
    UI.holidayNight,
    UI.free,
    UI.addDay,
    UI.addNight,
  ]
  inputs.forEach(el => {
    if (el) el.value = ''
  })

  if (UI.checkHoliday) UI.checkHoliday.checked = false
  if (UI.checkAdditionally) UI.checkAdditionally.checked = false
  if (UI.checkAdvance) UI.checkAdvance.checked = false

  hideElement(UI.holidayWrapper)
  hideElement(UI.blockAdditionally)
  hideElement(UI.blockAdditionallyNight)
  closeHelpTooltip()
  storage.remove(CONFIG.STORAGE_KEY_INPUT1)
}

// ==========================================
// 11. PWA И SERVICE WORKER
// ==========================================
const isStandalone =
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone
// Улучшенное определение iOS (включая iPad в режиме Desktop)
const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

let deferredPrompt = null

function showInstallButton() {
  if (document.querySelector('.install-btn') || isStandalone) return

  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  )
  let buttonText = isMobile ? '📱 Установить' : '➕ Установить приложение'
  if (isIOS) buttonText = '📲 Добавить на главный экран'

  const installBtn = document.createElement('button')
  installBtn.textContent = buttonText
  installBtn.className = 'install-btn'
  installBtn.style.cssText = `
        position: fixed; bottom: ${isMobile ? '100px' : '30px'}; right: ${isMobile ? '10px' : '20px'};
        background: linear-gradient(135deg, #1668e3, #0d47a1); color: white;
        padding: ${isMobile ? '10px 16px' : '12px 24px'}; border: none; border-radius: 25px;
        cursor: pointer; z-index: 1000; font-size: ${isMobile ? '13px' : '14px'};
        font-weight: 600; box-shadow: 0 4px 12px rgba(22, 104, 227, 0.3);
        max-width: ${isMobile ? '140px' : '180px'}; word-wrap: break-word; text-align: center;
        opacity: 0; transform: translateY(20px); transition: opacity 0.3s ease, transform 0.3s ease;
    `

  installBtn.addEventListener('click', async () => {
    if (isIOS) {
      alert(
        'Для установки приложения:\n1. Нажмите кнопку "Поделиться"\n2. Выберите "На экран «Домой»"\n3. Нажмите "Добавить"'
      )
      return
    }

    if (!deferredPrompt) return
    installBtn.textContent = 'Устанавливается...'
    installBtn.disabled = true

    try {
      deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      if (outcome === 'accepted') {
        installBtn.textContent = '✓ Установлено!'
        setTimeout(() => {
          installBtn.style.opacity = '0'
          setTimeout(() => installBtn.remove(), 300)
        }, 1500)
      } else {
        installBtn.textContent = buttonText
        installBtn.disabled = false
      }
    } catch (error) {
      installBtn.textContent = buttonText
      installBtn.disabled = false
    }
    deferredPrompt = null
  })

  document.body.appendChild(installBtn)
  setTimeout(() => {
    installBtn.style.opacity = '1'
    installBtn.style.transform = 'translateY(0)'
  }, 100)
  setTimeout(() => {
    if (installBtn.parentNode) {
      installBtn.style.opacity = '0'
      setTimeout(() => {
        if (installBtn.parentNode) installBtn.remove()
      }, 300)
    }
  }, 10000)
}

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault()
  deferredPrompt = e
  if (!isIOS) showInstallButton()
})

if (isIOS && !isStandalone) {
  window.addEventListener('load', () => setTimeout(showInstallButton, 2000))
}

function initServiceWorker() {
  if (!('serviceWorker' in navigator)) return

  window.addEventListener('load', () => {
    // Используем относительный путь, который корректно работает и в корне, и в подпапках (GitHub Pages)
    navigator.serviceWorker.register('sw.js').catch(error => {
      console.warn('SW registration failed:', error)
    })
  })
}

// ==========================================
// 12. ИНИЦИАЛИЗАЦИЯ ПРИЛОЖЕНИЯ И ЛОАДЕР
// ==========================================
function initApp() {
  initTheme()
  initInputListeners()
  initCheckboxes()
  initHelpTooltip()
  restoreUIState()
  initServiceWorker()

  if (UI.submit) {
    UI.submit.addEventListener('click', () => {
      if (calculateSalary()) showElement(UI.resultBlock)
      else hideElement(UI.resultBlock)
    })
  }
  if (UI.clean) UI.clean.addEventListener('click', clearAll)
}

function initLoader() {
  const loader = document.getElementById('pwa-loader')
  const appContent = document.getElementById('app-content')

  function hideLoader() {
    if (!loader) {
      if (appContent) {
        appContent.style.display = 'block'
        appContent.classList.add('show')
      }
      document.body.classList.add('pwa-loaded')
      return
    }

    loader.style.opacity = '0'

    setTimeout(() => {
      loader.style.display = 'none'
      if (appContent) {
        appContent.style.display = 'block'
        appContent.classList.add('show')
      }
      document.body.classList.add('pwa-loaded')
    }, 300)
  }

  window.addEventListener(
    'load',
    () => {
      setTimeout(hideLoader, 500)
    },
    { once: true }
  )

  setTimeout(hideLoader, isStandalone ? 2500 : 1500)
}

// Запуск
if (document.readyState === 'loading') {
  document.addEventListener(
    'DOMContentLoaded',
    () => {
      initApp()
      initLoader()
    },
    { once: true }
  )
} else {
  initApp()
  initLoader()
}
