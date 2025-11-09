// Performance optimization utilities for client

export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  wait: number
): ((...args: Parameters<T>) => void) => {
  let timeout: NodeJS.Timeout | null = null

  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout)
    }
    timeout = setTimeout(() => func(...args), wait)
  }
}

export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  limit: number
): ((...args: Parameters<T>) => void) => {
  let inThrottle: boolean

  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => (inThrottle = false), limit)
    }
  }
}

export const memoize = <T extends (...args: any[]) => any>(
  func: T,
  keyGenerator?: (...args: Parameters<T>) => string
): T => {
  const cache = new Map<string, ReturnType<T>>()

  return ((...args: Parameters<T>) => {
    const key = keyGenerator ? keyGenerator(...args) : JSON.stringify(args)

    if (cache.has(key)) {
      return cache.get(key)
    }

    const result = func(...args)
    cache.set(key, result)
    return result
  }) as T
}

export const batchUpdates = (updates: (() => void)[], delay: number = 0): Promise<void> => {
  return new Promise((resolve) => {
    if (delay > 0) {
      setTimeout(() => {
        updates.forEach((update) => update())
        resolve()
      }, delay)
    } else {
      updates.forEach((update) => update())
      resolve()
    }
  })
}

export const createVirtualScroll = <T>(
  items: T[],
  itemHeight: number,
  containerHeight: number,
  scrollTop: number
) => {
  const visibleStart = Math.floor(scrollTop / itemHeight)
  const visibleEnd = Math.min(
    visibleStart + Math.ceil(containerHeight / itemHeight) + 1,
    items.length
  )

  return {
    visibleItems: items.slice(visibleStart, visibleEnd),
    startIndex: visibleStart,
    endIndex: visibleEnd,
    totalHeight: items.length * itemHeight,
    offsetY: visibleStart * itemHeight,
  }
}

export const measurePerformance = <T extends (...args: any[]) => any>(
  func: T,
  label?: string
): T => {
  return ((...args: Parameters<T>) => {
    const start = performance.now()
    const result = func(...args)
    const end = performance.now()

    if (label) {
      console.log(`${label}: ${end - start}ms`)
    }

    return result
  }) as T
}
