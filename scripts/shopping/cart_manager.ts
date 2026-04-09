import type { SeasonalFood } from '../recommendation/types';
import { searchProduct } from '../data_source/seasonal/dingdong';

/**
 * 购物车商品项
 */
export interface CartItem {
  name: string;
  price?: number;
  quantity: number;
  platform: '叮咚' | '盒马';
}

/**
 * 购物车
 */
export interface ShoppingCart {
  platform: '叮咚' | '盒马';
  items: CartItem[];
  totalPrice: number;
  note?: string;
}

/**
 * 叮咚购物车管理器
 */
export class DingdongCartManager {
  private items: CartItem[] = [];

  /**
   * 添加商品
   */
  async addItem(name: string, quantity: number = 1): Promise<boolean> {
    try {
      // 搜索商品获取价格
      const products = await searchProduct(name);
      const product = products.find(p => 
        p.name.includes(name) || name.includes(p.name)
      );

      this.items.push({
        name,
        price: product?.price,
        quantity,
        platform: '叮咚',
      });

      return true;
    } catch (error) {
      console.error('[Cart] addItem error:', error);
      return false;
    }
  }

  /**
   * 批量添加商品
   */
  async addItems(names: string[]): Promise<boolean> {
    for (const name of names) {
      await this.addItem(name);
    }
    return true;
  }

  /**
   * 获取购物车内容
   */
  getCart(): ShoppingCart {
    const totalPrice = this.items.reduce((sum, item) => {
      return sum + (item.price || 0) * item.quantity;
    }, 0);

    return {
      platform: '叮咚',
      items: [...this.items],
      totalPrice: Math.round(totalPrice * 100) / 100,
    };
  }

  /**
   * 清空购物车
   */
  clear(): void {
    this.items = [];
  }

  /**
   * 移除商品
   */
  removeItem(name: string): void {
    this.items = this.items.filter(item => !item.name.includes(name));
  }

  /**
   * 生成购物清单文本
   */
  generateListText(): string {
    const cart = this.getCart();
    let text = `🛒 ${cart.platform} 购物清单\n\n`;

    for (const item of cart.items) {
      const priceStr = item.price ? `¥${item.price}` : '价格待查';
      text += `□ ${item.name} x${item.quantity}: ${priceStr}\n`;
    }

    text += `\n合计: ¥${cart.totalPrice}`;

    if (cart.totalPrice >= 49) {
      text += ' (参与满49减5活动)';
    }

    return text;
  }
}

// 默认购物车实例
let defaultCart: DingdongCartManager | null = null;

/**
 * 获取默认购物车
 */
export function getDefaultCart(): DingdongCartManager {
  if (!defaultCart) {
    defaultCart = new DingdongCartManager();
  }
  return defaultCart;
}

/**
 * 添加商品到购物车（便捷函数）
 */
export async function addToCart(names: string[]): Promise<ShoppingCart> {
  const cart = getDefaultCart();
  await cart.addItems(names);
  return cart.getCart();
}

/**
 * 清空购物车
 */
export function clearCart(): void {
  const cart = getDefaultCart();
  cart.clear();
}
