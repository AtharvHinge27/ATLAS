export interface ValidationResult {
  valid: boolean
  errors: Record<string, string>
}

export function validateRequiredText(value: string, fieldName: string, minLength = 1, maxLength = 120): string | null {
  const trimmed = value.trim()
  if (trimmed.length < minLength) {
    return `${fieldName} is required`
  }
  if (trimmed.length > maxLength) {
    return `${fieldName} must be under ${maxLength} characters`
  }
  return null
}

export function validatePositiveNumber(value: number, fieldName: string, min = 1, max = 1440): string | null {
  if (Number.isNaN(value) || value < min || value > max) {
    return `${fieldName} must be between ${min} and ${max}`
  }
  return null
}

export function validateDateRange(startDate: string, endDate: string): string | null {
  if (!startDate || !endDate) return null
  if (endDate < startDate) {
    return 'Deadline cannot be earlier than start date'
  }
  return null
}
