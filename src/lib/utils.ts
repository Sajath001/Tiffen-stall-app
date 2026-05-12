import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function sendNotification(title: string, options?: NotificationOptions) {
  if (!("Notification" in window)) {
    console.log("This browser does not support desktop notification");
    return;
  }

  if (Notification.permission === "granted") {
    new Notification(title, options);
  } else if (Notification.permission !== "denied") {
    Notification.requestPermission().then(permission => {
      if (permission === "granted") {
        new Notification(title, options);
      }
    });
  }
}

export const CATEGORIES = ['Breakfast', 'Lunch', 'Dinner', 'Beverages', 'Snacks', 'Add-ons', 'Other'] as const;
export const EXPENSE_CATEGORIES = ['Stock Purchase', 'Grocery', 'Rent', 'Electricity', 'Salary', 'Maintenance', 'Other'] as const;

export const INITIAL_ITEMS = [
  { name: 'Idly (2 pcs)', category: 'Breakfast', price: 20, stockQuantity: 100, lowStockAlert: 20 },
  { name: 'Plain Dosa', category: 'Breakfast', price: 30, stockQuantity: 50, lowStockAlert: 10 },
  { name: 'Masala Dosa', category: 'Breakfast', price: 45, stockQuantity: 30, lowStockAlert: 5 },
  { name: 'Pongal', category: 'Breakfast', price: 40, stockQuantity: 40, lowStockAlert: 10 },
  { name: 'Medu Vada', category: 'Snacks', price: 10, stockQuantity: 50, lowStockAlert: 10 },
  { name: 'Full Meals', category: 'Lunch', price: 80, stockQuantity: 30, lowStockAlert: 5 },
  { name: 'Chicken Biryani', category: 'Lunch', price: 120, stockQuantity: 20, lowStockAlert: 5 },
  { name: 'Parotta (2 pcs)', category: 'Dinner', price: 30, stockQuantity: 60, lowStockAlert: 15 },
  { name: 'Chapathi (2 pcs)', category: 'Dinner', price: 30, stockQuantity: 40, lowStockAlert: 10 },
  { name: 'Tea', category: 'Beverages', price: 10, stockQuantity: 100, lowStockAlert: 20 },
  { name: 'Filter Coffee', category: 'Beverages', price: 15, stockQuantity: 100, lowStockAlert: 20 }
];
