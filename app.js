const calculatorElem = document.getElementById('calculator')
const inputTariff = document.getElementById('input-tariff')
const inputAllShifts = document.getElementById('input-all-shifts')
const inputNight = document.getElementById('input-night')
const inputHoliday = document.getElementById('input-holiday')
const inputHolidayNight = document.getElementById('input-holiday-night')
const inputAdditionally = document.getElementById('input-additionally')
const inputAdditionallyNight = document.getElementById('input-additionally-night')
const blockAdditionally = document.getElementById('input__block__additionally')
const blockAdditionallyNight = document.getElementById('input__block__additionally__night')
const inputFree = document.getElementById('input-free')
const checkboxAdvance = document.getElementById('checkbox-advance')
const checkboxAdditionally = document.getElementById('checkbox-additionally')
const checkboxHoliday = document.getElementById('checkbox-holiday')
const holidayWrapper = document.getElementById('holiday-wrapper')
const submitBtn = document.getElementById('submit')
const cleanInput = document.getElementById('clean')
const blockResult = document.getElementById('block--result')
const checkboxBlock = document.getElementById('checkbox__block')
const helpWrapper = document.getElementById('help-wrapper')
const helpBtn = document.getElementById('help-btn')

let sum,
  sumSalary,
  sumClean,
  sumNal,
  sumNight,
  sumMilk,
  sumWeekend,
  sumHarmfulConditions,
  sumSalaryPercent,
  sumHolidaySalary,
  sumNightHoliday,
  sumAdditionally,
  sumAdditionallyNight

// ==========================================
// ЛОГИКА ТЕМНОЙ ТЕМЫ
// ==========================================
const themeToggleBtn = document.getElementById('theme-toggle')
const metaThemeColor = document.querySelector('meta[name="theme-color"]')

function applyTheme(theme) {
  const html = document.documentElement
  if (theme === 'dark') {
    document.body.classList.add('dark-theme')
    html.style.colorScheme = 'dark'
    if (themeToggleBtn) themeToggleBtn.textContent = '☀️'
    if (metaThemeColor) metaThemeColor.setAttribute('content', '#121212')
  } else {
    document.body.classList.remove('dark-theme')
    html.style.colorScheme = 'light'
    if (themeToggleBtn) themeToggleBtn.textContent = '🌙'
    if (metaThemeColor) metaThemeColor.setAttribute('content', '#1668e3')
  }
}

function initTheme() {
  const savedTheme = localStorage.getItem('app_theme')
  if (savedTheme) {
    applyTheme(savedTheme)
  } else {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
    applyTheme(prefersDark ? 'dark' : 'light')
  }
}

if (themeToggleBtn) {
  themeToggleBtn.addEventListener('click', () => {
    const isDark = document.body.classList.contains('dark-theme')
    const newTheme = isDark ? 'light' : 'dark'
    applyTheme(newTheme)
    localStorage.setItem('app_theme', newTheme)
  })
}

window.addEventListener('DOMContentLoaded', initTheme)
initTheme()

// ==========================================
// КОНСТАНТЫ
// ==========================================
const STORAGE_KEY_INPUT1 = 'calculator_input1'
const HOURS_IN_SHIFT = 8
const NIGHT_PERCENT = 40
const MILK_COMPENSATION = 40
const WEEKEND_PERCENT = 50
const TAX_PERCENT = 13
const HARMFUL_PERCENT = 4
const MAX_INPUT1 = 9999
const MAX_INPUT_OTHERS = 99
const MAX_HOLIDAY_HOURS = 999
const MAX_ADDITIONALLY_HOURS = 999

const MAX_LENGTHS = {
  'input-tariff': 4,
  'input-all-shifts': 2,
  'input-night': 2,
  'input-holiday': 3, // Изменено: теперь это часы (до 999)
  'input-free': 2,
  'input-holiday-night': 3,
  'input-additionally': 3,
  'input-additionally-night': 3,
}
Object.entries(MAX_LENGTHS).forEach(([id, len]) => {
  const el = document.getElementById(id)
  if (el) el.setAttribute('maxlength', len)
})

// === Хелперы видимости блоков ===
const showBlock = el => el && el.classList.add('is-visible')
const hideBlock = el => el && el.classList.remove('is-visible')

// === Тост-уведомления ===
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

// === Звук и вибрация ===
let audioCtx = null
let audioUnlocked = false

function unlockAudio() {
  if (audioUnlocked) return
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return
      audioCtx = new AC()
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {})
    }
    audioUnlocked = true
  } catch (e) {}
}

if (calculatorElem) {
  calculatorElem.addEventListener('pointerdown', unlockAudio, { once: true })
}
document.addEventListener('keydown', unlockAudio, { once: true })

function playErrorSound() {
  try {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext
      if (!AC) return
      audioCtx = new AC()
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {})
    }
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

// === Копирование результата ===
function copyResult() {
  if (sum == null) return
  const text = [
    `Зарплата: ${formatMoney(sumClean)}`,
    `Начислено: ${formatMoney(sum)}`,
    `Оклад: ${formatMoney(sumSalaryPercent)}`,
    `Налог: ${formatMoney(sumNal)}`,
  ].join('\n')

  const onCopied = () => {
    const btn = blockResult.querySelector('.copy-result-btn')
    if (!btn) return
    const original = btn.textContent
    btn.textContent = '✓ Скопировано'
    setTimeout(() => {
      if (btn) btn.textContent = original
    }, 1500)
  }

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(onCopied)
      .catch(() => {
        fallbackCopy(text)
        onCopied()
      })
  } else {
    fallbackCopy(text)
    onCopied()
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  try {
    document.execCommand('copy')
  } catch (e) {}
  document.body.removeChild(ta)
}

blockResult.addEventListener('click', e => {
  if (e.target.closest('.copy-result-btn')) {
    copyResult()
  }
})

// === IIFE: лоадер ===
;(function () {
  document.addEventListener('DOMContentLoaded', function () {
    const appContent = document.getElementById('app-content')
    const loader = document.getElementById('pwa-loader')
    const loaderMessage = document.getElementById('loader-message')

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent
    )
    const isGitHubPages = window.location.hostname.includes('github.io')

    function hideLoader() {
      if (!loader) return
      loader.style.opacity = '0'
      setTimeout(function () {
        loader.style.display = 'none'
        if (appContent) {
          appContent.style.display = 'block'
          setTimeout(function () {
            appContent.classList.add('show')
            appContent.classList.add('content-fade-in')
          }, 50)
        }
        document.body.classList.add('pwa-loaded')
      }, 300)
    }

    const messages = {
      pwa: ['Инициализация калькулятора...', 'Загрузка данных...', 'Почти готово...'],
      browser: ['Загрузка...', 'Готово!'],
    }

    let messageIndex = 0
    let messageInterval

    function updateLoaderMessage() {
      if (loaderMessage) {
        const messageList = isStandalone ? messages.pwa : messages.browser
        if (messageIndex < messageList.length) {
          loaderMessage.textContent = messageList[messageIndex]
          messageIndex++
        } else {
          clearInterval(messageInterval)
        }
      }
    }

    if (loaderMessage) {
      messageInterval = setInterval(updateLoaderMessage, 800)
    }

    let loaderTime = isStandalone ? 2500 : isMobile ? 1500 : 800
    if (isGitHubPages) loaderTime += 1000

    window.addEventListener('load', function () {
      setTimeout(hideLoader, 500)
    })

    setTimeout(function () {
      if (loader && loader.style.display !== 'none') hideLoader()
    }, 5000)

    setTimeout(hideLoader, loaderTime)

    if (!localStorage.getItem('app_first_launch')) {
      localStorage.setItem('app_first_launch', new Date().toISOString())
    }
  })

  let deferredPrompt
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault()
    deferredPrompt = e
  })
})()

// === Валидация ===
function validateAllInputs() {
  const hourlyRate = getNumberValue(inputTariff)
  const totalShifts = getNumberValue(inputAllShifts)
  const nightShifts = getNumberValue(inputNight)
  const weekendShifts = getNumberValue(inputFree)

  let hasErrors = false

  if (!hourlyRate || !totalShifts) {
    if (!hourlyRate) markError(inputTariff)
    if (!totalShifts) markError(inputAllShifts)
    hasErrors = true
  } else {
    inputTariff.classList.remove('error')
    inputAllShifts.classList.remove('error')
  }

  if (nightShifts > totalShifts) {
    markError(inputNight)
    hasErrors = true
  } else {
    inputNight.classList.remove('error')
  }

  if (weekendShifts > totalShifts) {
    markError(inputFree)
    hasErrors = true
  } else {
    inputFree.classList.remove('error')
  }

  // Праздничные и доп. часы не валидируются по сменам
  inputHoliday.classList.remove('error')
  inputHolidayNight.classList.remove('error')
  inputAdditionally.classList.remove('error')
  inputAdditionallyNight.classList.remove('error')

  return !hasErrors
}

function validateInputs() {
  const hourlyRate = getNumberValue(inputTariff)
  const totalShifts = getNumberValue(inputAllShifts)

  if (!hourlyRate || !totalShifts) {
    showError('заполните все обязательные поля (тарифная ставка и общее количество смен)!')
    if (!hourlyRate) markError(inputTariff)
    if (!totalShifts) markError(inputAllShifts)
    return false
  }

  if (hourlyRate) inputTariff.classList.remove('error')
  if (totalShifts) inputAllShifts.classList.remove('error')

  return true
}

// === Трекинг видимости блоков ===
function trackInput(input) {
  input.addEventListener('input', () => {
    const value = parseFloat(input.value)
    if (!isNaN(value) && value > 0) {
      showBlock(checkboxBlock)
    } else {
      hideBlock(checkboxBlock)
    }
  })
}
trackInput(inputHoliday)

function trackCheckboxHoliday(checkbox) {
  checkbox.addEventListener('change', () => {
    if (checkbox.checked) {
      showBlock(holidayWrapper)
    } else {
      hideBlock(holidayWrapper)
    }
  })
}
trackCheckboxHoliday(checkboxHoliday)

function trackCheckbox(checkbox) {
  checkbox.addEventListener('change', () => {
    if (checkbox.checked) {
      showBlock(blockAdditionally)
      showBlock(blockAdditionallyNight)
    } else {
      hideBlock(blockAdditionally)
      hideBlock(blockAdditionallyNight)
      closeHelpTooltip()
    }
  })
}
trackCheckbox(checkboxAdditionally)

// === Подсказка «?» ===
const isHoverCapable =
  window.matchMedia('(hover: hover)').matches && window.matchMedia('(pointer: fine)').matches

function openHelpTooltip() {
  if (!helpWrapper || !helpBtn) return
  helpWrapper.classList.add('is-open')
  helpBtn.setAttribute('aria-expanded', 'true')
}

function closeHelpTooltip() {
  if (!helpWrapper || !helpBtn) return
  helpWrapper.classList.remove('is-open')
  helpBtn.setAttribute('aria-expanded', 'false')
}

function toggleHelpTooltip() {
  if (!helpWrapper) return
  if (helpWrapper.classList.contains('is-open')) {
    closeHelpTooltip()
  } else {
    openHelpTooltip()
  }
}

if (helpWrapper && helpBtn) {
  if (isHoverCapable) {
    helpWrapper.addEventListener('mouseenter', openHelpTooltip)
    helpWrapper.addEventListener('mouseleave', () => {
      closeHelpTooltip()
      helpBtn.blur()
    })
    helpBtn.addEventListener('click', e => {
      e.preventDefault()
      toggleHelpTooltip()
    })
  } else {
    let lastPointerToggle = 0
    helpBtn.addEventListener('pointerdown', e => {
      e.preventDefault()
      e.stopPropagation()
      lastPointerToggle = Date.now()
      if (helpWrapper.classList.contains('is-open')) {
        closeHelpTooltip()
        helpBtn.blur()
      } else {
        openHelpTooltip()
      }
    })

    document.addEventListener('click', e => {
      if (Date.now() - lastPointerToggle < 350) return
      if (!helpWrapper.contains(e.target)) {
        closeHelpTooltip()
        helpBtn.blur()
      }
    })
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      closeHelpTooltip()
      helpBtn.blur()
    }
  })
}

// === Сохранение / восстановление ===
let saveTimeout
let lastSavedTariff = null

const saveInput1 = () => {
  clearTimeout(saveTimeout)
  saveTimeout = setTimeout(() => {
    const value = inputTariff.value
    if (value === lastSavedTariff) return
    lastSavedTariff = value
    localStorage.setItem(STORAGE_KEY_INPUT1, value)
  }, 500)
}

const loadInput1 = () => {
  const saved = localStorage.getItem(STORAGE_KEY_INPUT1)
  if (saved !== null && saved !== '') {
    inputTariff.value = saved
    lastSavedTariff = saved
  }
}

const clearInput1 = () => {
  localStorage.removeItem(STORAGE_KEY_INPUT1)
  lastSavedTariff = null
}

window.addEventListener('DOMContentLoaded', loadInput1)

window.addEventListener('DOMContentLoaded', () => {
  if (checkboxHoliday.checked) {
    showBlock(holidayWrapper)
  }
  if (checkboxAdditionally.checked) {
    showBlock(blockAdditionally)
    showBlock(blockAdditionallyNight)
  }
})

// === Обработка ввода ===
calculatorElem.addEventListener('input', e => {
  if (
    /^(inputTariff|inputAllShifts|inputNight|inputHoliday|inputHolidayNight|inputFree|inputAdditionally|inputAdditionallyNight)$/.test(
      e.target.dataset.type
    )
  ) {
    examinationInput(e)
    if (e.target.dataset.type === 'inputTariff') saveInput1()
    e.target.classList.remove('error')
    hideToast()
  }
})

const allInputs = [
  inputTariff,
  inputAllShifts,
  inputNight,
  inputHoliday,
  inputFree,
  inputHolidayNight,
  inputAdditionally,
  inputAdditionallyNight,
]

function clearAllInputErrors() {
  allInputs.forEach(input => {
    if (input) input.classList.remove('error')
  })
}

allInputs.forEach(input => {
  if (input) {
    input.addEventListener('blur', () => {
      validateAllInputs()
    })
  }
})

calculatorElem.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('input')) {
    e.preventDefault()
    submitBtn.click()
  }
})

function validateShifts(total, night, weekend) {
  let isValid = true

  if (night > total) {
    markError(inputNight)
    isValid = false
  }

  if (weekend > total) {
    markError(inputFree)
    isValid = false
  }

  if (!isValid) {
    showValidationErrors()
    return false
  }

  return true
}

const examinationInput = e => {
  let value = e.target.value
  if (value === '') {
    e.target.value = ''
    return ''
  }
  value = value.replace(/\D/g, '')
  if (value === '') {
    e.target.value = ''
    return ''
  }

  let numericValue = parseInt(value, 10)
  if (isNaN(numericValue)) {
    e.target.value = ''
    return ''
  }

  if (e.target.id === 'input-tariff') {
    if (numericValue > MAX_INPUT1) numericValue = MAX_INPUT1
  } else if (e.target.id === 'input-holiday' || e.target.id === 'input-holiday-night') {
    if (numericValue > MAX_HOLIDAY_HOURS) numericValue = MAX_HOLIDAY_HOURS
  } else if (e.target.id === 'input-additionally' || e.target.id === 'input-additionally-night') {
    if (numericValue > MAX_ADDITIONALLY_HOURS) numericValue = MAX_ADDITIONALLY_HOURS
  } else {
    if (numericValue > MAX_INPUT_OTHERS) numericValue = MAX_INPUT_OTHERS
  }

  e.target.value = String(numericValue)
  return e.target.value
}

const allInputsForProtection = [
  inputTariff,
  inputAllShifts,
  inputNight,
  inputHoliday,
  inputHolidayNight,
  inputFree,
  inputAdditionally,
  inputAdditionallyNight,
]

allInputsForProtection.forEach(input => {
  if (input) {
    input.addEventListener('keydown', e => {
      if (
        e.key === 'Backspace' ||
        e.key === 'Delete' ||
        e.key === 'Tab' ||
        e.key === 'Escape' ||
        e.key === 'Enter' ||
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown' ||
        e.key === 'Home' ||
        e.key === 'End'
      ) {
        return
      }
      if (!/^\d$/.test(e.key)) {
        e.preventDefault()
      }
    })

    input.addEventListener('paste', e => {
      const pastedText = (e.clipboardData || window.clipboardData).getData('text')
      if (!/^\d+$/.test(pastedText)) {
        e.preventDefault()
        showError('Можно вставлять только цифры!')
      }
    })
  }
})

const getNumberValue = input => Number(input.value) || 0

const markError = input => {
  if (!input) return
  input.classList.remove('error')
  void input.offsetHeight
  input.classList.add('error')
}

const capitalizeFirst = str => str.charAt(0).toUpperCase() + str.slice(1)

const showError = message => {
  showErrorToast(message)
  playErrorSound()
  vibrateError()
}

const formatMoney = amount =>
  amount.toLocaleString('ru-RU', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }) + ' ₽'

// === Основной расчёт ===
function calculateSalary() {
  clearAllInputErrors()
  if (!validateInputs()) return false

  const [hourlyRate, totalShifts, nightShifts, holidayDayHours, weekendShifts, holidayNightHours] =
    [
      inputTariff,
      inputAllShifts,
      inputNight,
      inputHoliday, // Теперь это ЧАСЫ (день)
      inputFree,
      inputHolidayNight, // Теперь это ЧАСЫ (ночь)
    ].map(getNumberValue)

  if (!validateShifts(totalShifts, nightShifts, weekendShifts)) return false

  let additionallyHours = 0
  let additionallyNightHours = 0
  if (checkboxAdditionally.checked) {
    additionallyHours = getNumberValue(inputAdditionally)
    additionallyNightHours = getNumberValue(inputAdditionallyNight)
  }

  calculateValues(
    hourlyRate,
    totalShifts,
    nightShifts,
    holidayDayHours,
    weekendShifts,
    holidayNightHours,
    additionallyHours,
    additionallyNightHours
  )
  renderBlock()
  return true
}

function showValidationErrors() {
  const totalShifts = getNumberValue(inputAllShifts)
  const nightShifts = getNumberValue(inputNight)
  const weekendShifts = getNumberValue(inputFree)
  const hourlyRate = getNumberValue(inputTariff)

  if (!hourlyRate || !totalShifts) {
    showError('заполните все обязательные поля!')
    return
  }

  const errors = []
  if (nightShifts > totalShifts) errors.push('ночных смен')
  if (weekendShifts > totalShifts) errors.push('выходных смен')

  if (errors.length > 0) {
    let errorMessage
    if (errors.length === 2) {
      errorMessage = `${errors.join(' и ')} не может быть больше общего кол-ва!`
    } else {
      errorMessage = `${errors[0]} не может быть больше общего количества смен!`
    }
    showError(errorMessage)
  }
}

// === ИСПРАВЛЕННЫЙ РАСЧЁТ ===
function calculateValues(
  hourlyRate,
  totalShifts,
  nightShifts,
  holidayDayHours,
  weekendShifts,
  holidayNightHours,
  additionallyHours = 0,
  additionallyNightHours = 0
) {
  const shiftRate = hourlyRate * HOURS_IN_SHIFT
  const dayShifts = totalShifts - nightShifts

  const daySalary = shiftRate * dayShifts
  const nightRate = (shiftRate * NIGHT_PERCENT) / 100
  const nightSalary = (nightRate + shiftRate) * nightShifts

  // === Сборка доп. часов в смены ===
  let remainingNight = additionallyNightHours
  let remainingDay = additionallyHours

  let additionalNightShifts = 0
  let additionalDayShifts = 0

  additionalNightShifts += Math.floor(remainingNight / HOURS_IN_SHIFT)
  remainingNight = remainingNight % HOURS_IN_SHIFT

  if (remainingNight > 0 && remainingDay > 0) {
    const need = HOURS_IN_SHIFT - remainingNight
    const take = Math.min(need, remainingDay)
    remainingDay -= take
    remainingNight += take
    if (remainingNight === HOURS_IN_SHIFT) {
      additionalNightShifts += 1
      remainingNight = 0
    }
  }

  additionalDayShifts += Math.floor(remainingDay / HOURS_IN_SHIFT)
  remainingDay = remainingDay % HOURS_IN_SHIFT

  const additionallyNightHoursPaid =
    additionallyNightHours +
    (additionallyHours - remainingDay - additionalDayShifts * HOURS_IN_SHIFT)
  const additionallyDayHoursPaid =
    additionallyHours - (additionallyNightHoursPaid - additionallyNightHours)

  let addDaySalary = additionallyDayHoursPaid * hourlyRate
  let addNightSalary = additionallyNightHoursPaid * hourlyRate * (1 + NIGHT_PERCENT / 100)

  // === ПРАЗДНИЧНЫЕ ЧАСЫ ===
  // День: 100%
  const holidayDaySalary = holidayDayHours * hourlyRate
  // Ночь: база (100%) и надбавка (40%) отдельно
  const holidayNightBase = holidayNightHours * hourlyRate
  const holidayNightSurcharge = holidayNightHours * hourlyRate * (NIGHT_PERCENT / 100)

  // === АВАНС / МОЛОКО / ВЫХОДНЫЕ ===
  let milkCompensation
  let weekendSalary
  let holidayNightSalary

  if (checkboxAdvance.checked) {
    addDaySalary = 0
    addNightSalary = 0
    milkCompensation = 0
    weekendSalary = 0
    holidayNightSalary = holidayNightBase // В аванс только база, без 40%
  } else {
    const additionalFullShifts = additionalNightShifts + additionalDayShifts
    milkCompensation = (totalShifts + additionalFullShifts) * MILK_COMPENSATION
    weekendSalary = (weekendShifts * shiftRate * WEEKEND_PERCENT) / 100
    holidayNightSalary = holidayNightBase + holidayNightSurcharge
  }

  sumAdditionally = addDaySalary
  sumAdditionallyNight = addNightSalary
  sumHolidaySalary = holidayDaySalary
  sumNightHoliday = holidayNightSalary
  sumWeekend = weekendSalary
  sumMilk = milkCompensation
  sumNight = nightRate * nightShifts + addNightSalary

  // === ИТОГОВАЯ СУММА ===
  sum =
    daySalary +
    nightSalary +
    milkCompensation +
    weekendSalary +
    holidayDaySalary +
    holidayNightSalary +
    addDaySalary +
    addNightSalary

  const taxableAmount = sum - milkCompensation
  const taxAmount = (taxableAmount * TAX_PERCENT) / 100
  sumClean = sum - taxAmount
  sumNal = taxAmount

  // Оклад (базовая часть без надбавок и компенсаций)
  // Отнимаем только 40% надбавку за праздничную ночь (если не аванс)
  const holidayNightSurchargeForSalary = checkboxAdvance.checked ? 0 : holidayNightSurcharge
  sumSalary = sum - sumNight - sumMilk - sumWeekend - holidayNightSurchargeForSalary
  sumHarmfulConditions = (sumSalary * HARMFUL_PERCENT) / 100
  sumSalaryPercent = sumSalary - sumHarmfulConditions
}

function uncheckAllCheckboxes(checkbox) {
  checkbox.checked = false
}

function clearAll() {
  hideBlock(blockResult)
  clearAllInputErrors()

  const inputs = [
    inputTariff,
    inputAllShifts,
    inputNight,
    inputHoliday,
    inputFree,
    inputHolidayNight,
    inputAdditionally,
    inputAdditionallyNight,
  ]

  uncheckAllCheckboxes(checkboxHoliday)
  uncheckAllCheckboxes(checkboxAdvance)
  uncheckAllCheckboxes(checkboxAdditionally)
  hideBlock(checkboxBlock)
  hideBlock(blockAdditionally)
  hideBlock(blockAdditionallyNight)
  hideBlock(holidayWrapper)
  closeHelpTooltip()

  if (!inputs || !Array.isArray(inputs)) {
    clearInput1()
    return
  }

  inputs.forEach(input => {
    if (input && typeof input === 'object') {
      input.value = ''
    }
  })

  clearInput1()
}

function renderBlock() {
  let additionalBlocks = ''

  if (sumNight > 0) {
    additionalBlocks += `
    <div class="fl">
      <img src="img/crescent-moon.svg" alt="night" width="20px"> Ночные: 
      <span class="result-sp">${formatMoney(sumNight)}</span>
    </div>`
  }

  if (sumWeekend > 0) {
    additionalBlocks += `
    <div class="fl">
      <img src="img/money-with-wings.svg" alt="money" width="20px"> Доп. начисления:
      <span class="result-sp">${formatMoney(sumWeekend)}</span>
    </div>`
  }

  if (sumHolidaySalary > 0) {
    additionalBlocks += `
    <div class="fl">
      <img src="img/santa-claus.svg" alt="holiday" width="20px" height="20px"> Праздничные (день): 
      <span class="result-sp">${formatMoney(sumHolidaySalary)}</span>
    </div>`
  }

  if (sumNightHoliday > 0) {
    additionalBlocks += `
    <div class="fl">
      <img src="img/zzz.svg" alt="holiday-night" width="20px" height="20px"> Праздничные (ночь): 
      <span class="result-sp">${formatMoney(sumNightHoliday)}</span>
    </div>`
  }

  blockResult.innerHTML = `
    <div class="mb">
      <div class="subtitle">
        <img src="img/money-bag.svg" alt="money-bag" width="22px">
        <span>Размер зарплаты:</span>
      </div>
      <div class="result-sp-fs">
        <img src="img/bank.svg" alt="bank" width="28px">
        <span>${formatMoney(sumClean)}</span>
      </div>
    </div>
    <div class="fl">
      <img src="img/chart-increasing.svg" alt="chart-increasing" width="20px"> Начисленная сумма: 
      <span class="result-sp">${formatMoney(sum)}</span>
    </div>
    <div class="fl">
      <img src="img/briefcase.svg" alt="briefcase" width="20px"> Оклад: 
      <span class="result-sp">${formatMoney(sumSalaryPercent)}</span>
    </div>
    <div class="fl">
      <img src="img/glass-of-milk.svg" alt="milk" width="20px"> Компенсация молока: 
      <span class="result-sp">${formatMoney(sumMilk)}</span>
    </div>
    <div class="fl">
      <img src="img/radioactive.svg" alt="radioactive" width="20px"> Вредные условия: 
      <span class="result-sp">${formatMoney(sumHarmfulConditions)}</span>
    </div>
    ${additionalBlocks}
    <div class="fl">
    <img src="img/receipt.svg" alt="receipt" width="20px"> Сумма налога: 
    <span class="result-sp">${formatMoney(sumNal)}</span>
    </div>
    <button type="button" class="copy-result-btn">Скопировать результат</button>`
}

// === Кнопки ===
submitBtn.addEventListener('click', function () {
  const ok = calculateSalary()
  if (ok) {
    showBlock(blockResult)
  } else {
    hideBlock(blockResult)
  }
})

cleanInput.addEventListener('click', clearAll)

setTimeout(function () {
  const loader = document.getElementById('pwa-loader')
  const appContent = document.getElementById('app-content')
  if (loader && loader.style.display !== 'none') loader.style.display = 'none'
  if (appContent && appContent.style.display !== 'block') {
    appContent.style.display = 'block'
    appContent.classList.add('show')
  }
}, 10000)

// === Service Worker ===
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const isGitHubPages = window.location.hostname.includes('github.io')
    let swPath = '/sw.js'

    if (isGitHubPages) {
      const path = window.location.pathname
      const pathParts = path.split('/')
      if (pathParts.length > 2) swPath = '/' + pathParts[1] + '/sw.js'
    }

    navigator.serviceWorker
      .register(swPath)
      .then(registration => {
        registration.addEventListener('updatefound', () => {
          const newWorker = registration.installing
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              console.log('Доступна новая версия приложения')
            }
          })
        })
      })
      .catch(error => {
        if (isGitHubPages && error.message.includes('404')) {
          navigator.serviceWorker.register('/salary-calculator/sw.js').catch(() => {})
        }
      })
  })
}

// === Установка PWA ===
let deferredPrompt

window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault()
  deferredPrompt = e
  showInstallButton()
})

function showInstallButton() {
  if (document.querySelector('.install-btn')) return

  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  )
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent)

  let buttonText = isMobile ? '📱 Установить' : '➕ Установить приложение'
  if (isIOS) buttonText = '📲 Добавить на главный экран'

  const installBtn = document.createElement('button')
  installBtn.textContent = buttonText
  installBtn.className = 'install-btn'

  installBtn.style.cssText = `
        position: fixed;
        bottom: ${isMobile ? '100px' : '30px'};
        right: ${isMobile ? '10px' : '20px'};
        background: linear-gradient(135deg, #1668e3, #0d47a1);
        color: white;
        padding: ${isMobile ? '10px 16px' : '12px 24px'};
        border: none;
        border-radius: 25px;
        cursor: pointer;
        z-index: 1000;
        font-size: ${isMobile ? '13px' : '14px'};
        font-weight: 600;
        box-shadow: 0 4px 12px rgba(22, 104, 227, 0.3);
        max-width: ${isMobile ? '140px' : '180px'};
        word-wrap: break-word;
        text-align: center;
        opacity: 0;
        transform: translateY(20px);
        transition: opacity 0.3s ease, transform 0.3s ease;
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

window.addEventListener('appinstalled', () => {
  console.log('Приложение успешно установлено')
})
