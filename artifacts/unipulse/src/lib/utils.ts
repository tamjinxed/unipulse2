import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getRiskColorClass(level: 'green' | 'yellow' | 'orange' | 'red' | null | undefined, type: 'bg' | 'text' | 'border' = 'bg') {
  if (!level) return type === 'bg' ? 'bg-muted' : type === 'text' ? 'text-muted-foreground' : 'border-muted';
  
  if (type === 'bg') {
    return {
      'green': 'bg-risk-green text-white',
      'yellow': 'bg-risk-yellow text-white',
      'orange': 'bg-risk-orange text-white',
      'red': 'bg-risk-red text-white',
    }[level];
  } else if (type === 'text') {
    return {
      'green': 'text-risk-green',
      'yellow': 'text-risk-yellow',
      'orange': 'text-risk-orange',
      'red': 'text-risk-red',
    }[level];
  } else {
    return {
      'green': 'border-risk-green',
      'yellow': 'border-risk-yellow',
      'orange': 'border-risk-orange',
      'red': 'border-risk-red',
    }[level];
  }
}

export function getRiskLabel(level: 'green' | 'yellow' | 'orange' | 'red' | null | undefined) {
  if (!level) return 'Unknown';
  return {
    'green': 'Low Risk',
    'yellow': 'Moderate Risk',
    'orange': 'Elevated Risk',
    'red': 'High Risk',
  }[level];
}
