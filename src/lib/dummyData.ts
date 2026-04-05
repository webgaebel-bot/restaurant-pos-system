// Dummy data service for POS system - No database required

// Generate IDs for dummy data
let idCounter = 0;
const generateId = () => {
  idCounter++;
  return `id-${Date.now()}-${idCounter}`;
};

// Generate UUID-like string
const generateUUID = () => {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

// Dummy Users - Export for AuthContext
export const dummyUsers = [
  { id: "admin-1", email: "admin@restaurant.com", password: "admin123", full_name: "Admin User", role: "admin" },
  { id: "staff-1", email: "staff@restaurant.com", password: "staff123", full_name: "Staff Member", role: "staff" },
  { id: "manager-1", email: "manager@restaurant.com", password: "manager123", full_name: "Manager", role: "admin" },
];

// Dummy Tables
export const dummyTables = [
  { id: "table-1", name: "Table 1", status: "available", capacity: 4 },
  { id: "table-2", name: "Table 2", status: "occupied", capacity: 4 },
  { id: "table-3", name: "Table 3", status: "available", capacity: 6 },
  { id: "table-4", name: "Table 4", status: "reserved", capacity: 2 },
  { id: "table-5", name: "Table 5", status: "available", capacity: 4 },
  { id: "table-6", name: "Table 6", status: "occupied", capacity: 8 },
  { id: "table-7", name: "Outdoor 1", status: "available", capacity: 4 },
  { id: "table-8", name: "Outdoor 2", status: "available", capacity: 4 },
];

// Dummy Categories
export const dummyCategories = [
  { id: "cat-1", name: "Appetizers" },
  { id: "cat-2", name: "Main Course" },
  { id: "cat-3", name: "Desserts" },
  { id: "cat-4", name: "Beverages" },
  { id: "cat-5", name: "Sides" },
];

// Dummy Menu Items
export const dummyMenuItems = [
  { id: "item-1", name: "Spring Rolls", price: 450, category_id: "cat-1", is_available: true, stock_quantity: 50, track_stock: true },
  { id: "item-2", name: "Chicken Wings", price: 650, category_id: "cat-1", is_available: true, stock_quantity: 30, track_stock: true },
  { id: "item-3", name: "Chicken Karahi", price: 1200, category_id: "cat-2", is_available: true, stock_quantity: 20, track_stock: true },
  { id: "item-4", name: "Mutton Biryani", price: 850, category_id: "cat-2", is_available: true, stock_quantity: 25, track_stock: true },
  { id: "item-5", name: "Beef Burger", price: 550, category_id: "cat-2", is_available: true, stock_quantity: 40, track_stock: true },
  { id: "item-6", name: "Chicken Tikka", price: 950, category_id: "cat-2", is_available: true, stock_quantity: 15, track_stock: true },
  { id: "item-7", name: "Gulab Jamun", price: 200, category_id: "cat-3", is_available: true, stock_quantity: 100, track_stock: true },
  { id: "item-8", name: "Kheer", price: 250, category_id: "cat-3", is_available: true, stock_quantity: 80, track_stock: true },
  { id: "item-9", name: "Coca Cola", price: 80, category_id: "cat-4", is_available: true, stock_quantity: 200, track_stock: true },
  { id: "item-10", name: "Fresh Juice", price: 150, category_id: "cat-4", is_available: true, stock_quantity: 50, track_stock: true },
  { id: "item-11", name: "Mineral Water", price: 50, category_id: "cat-4", is_available: true, stock_quantity: 500, track_stock: true },
  { id: "item-12", name: "Naan", price: 30, category_id: "cat-5", is_available: true, stock_quantity: 100, track_stock: true },
  { id: "item-13", name: "Raita", price: 80, category_id: "cat-5", is_available: true, stock_quantity: 60, track_stock: true },
  { id: "item-14", name: "Salad", price: 120, category_id: "cat-5", is_available: true, stock_quantity: 40, track_stock: true },
];

// Dummy Orders
export const dummyOrders = [
  {
    id: "order-1",
    table_id: "table-2",
    status: "active",
    subtotal: 2250,
    tax_percent: 17,
    tax_amount: 382.50,
    discount_amount: 0,
    total: 2632.50,
    payment_status: "pending",
    amount_paid: 0,
    created_at: new Date(Date.now() - 3600000).toISOString(),
    created_by: "staff-1",
  },
  {
    id: "order-2",
    table_id: "table-6",
    status: "active",
    subtotal: 4500,
    tax_percent: 17,
    tax_amount: 765,
    discount_amount: 200,
    total: 5065,
    payment_status: "partial",
    amount_paid: 2500,
    created_at: new Date(Date.now() - 7200000).toISOString(),
    created_by: "staff-1",
  },
  {
    id: "order-3",
    table_id: "table-1",
    status: "completed",
    subtotal: 1800,
    tax_percent: 17,
    tax_amount: 306,
    discount_amount: 0,
    total: 2106,
    payment_status: "paid",
    amount_paid: 2106,
    completed_at: new Date(Date.now() - 86400000).toISOString(),
    created_at: new Date(Date.now() - 90000000).toISOString(),
    created_by: "admin-1",
  },
];

// Dummy Order Items
export const dummyOrderItems = [
  { id: "oi-1", order_id: "order-1", item_id: "item-3", item_name: "Chicken Karahi", item_price: 1200, quantity: 1, notes: "Less spicy", status: "ready" },
  { id: "oi-2", order_id: "order-1", item_id: "item-12", item_name: "Naan", item_price: 30, quantity: 4, notes: "", status: "served" },
  { id: "oi-3", order_id: "order-1", item_id: "item-9", item_name: "Coca Cola", item_price: 80, quantity: 2, notes: "", status: "served" },
  { id: "oi-4", order_id: "order-2", item_id: "item-4", item_name: "Mutton Biryani", item_price: 850, quantity: 3, notes: "Extra raita", status: "preparing" },
  { id: "oi-5", order_id: "order-2", item_id: "item-14", item_name: "Salad", item_price: 120, quantity: 2, notes: "", status: "pending" },
  { id: "oi-6", order_id: "order-2", item_id: "item-10", item_name: "Fresh Juice", item_price: 150, quantity: 4, notes: "", status: "pending" },
  { id: "oi-7", order_id: "order-3", item_id: "item-5", item_name: "Beef Burger", item_price: 550, quantity: 2, notes: "No mayo", status: "served" },
  { id: "oi-8", order_id: "order-3", item_id: "item-9", item_name: "Coca Cola", item_price: 80, quantity: 2, notes: "", status: "served" },
  { id: "oi-9", order_id: "order-3", item_id: "item-7", item_name: "Gulab Jamun", item_price: 200, quantity: 2, notes: "", status: "served" },
];

// Dummy Reservations
export const dummyReservations = [
  {
    id: "res-1",
    table_id: "table-4",
    customer_name: "Ahmed Khan",
    customer_phone: "+92 300 1234567",
    party_size: 2,
    reservation_date: new Date().toISOString().split("T")[0],
    reservation_time: "19:00",
    notes: "Anniversary dinner",
    status: "confirmed",
  },
  {
    id: "res-2",
    table_id: "table-3",
    customer_name: "Fatima Ali",
    customer_phone: "+92 321 9876543",
    party_size: 6,
    reservation_date: new Date().toISOString().split("T")[0],
    reservation_time: "20:30",
    notes: "Birthday celebration",
    status: "confirmed",
  },
  {
    id: "res-3",
    table_id: "table-5",
    customer_name: "Usman Malik",
    customer_phone: "+92 333 4567890",
    party_size: 4,
    reservation_date: new Date(Date.now() + 86400000).toISOString().split("T")[0],
    reservation_time: "13:00",
    notes: "Business lunch",
    status: "confirmed",
  },
];

// Dummy Settings
export const dummySettings = {
  restaurant_name: "Spice Garden Restaurant",
  tax_percent: "17",
  currency: "PKR",
  kitchen_display_enabled: "true",
};

// Mock database operations
class DummyDatabase {
  private tables = [...dummyTables];
  private orders = [...dummyOrders];
  private orderItems = [...dummyOrderItems];
  private menuItems = [...dummyMenuItems];
  private categories = [...dummyCategories];
  private reservations = [...dummyReservations];
  private settings = { ...dummySettings };
  private payments: any[] = [];
  private inventoryTransactions: any[] = [];

  // Tables
  async getTables() {
    return { data: this.tables, error: null };
  }

  async updateTable(id: string, updates: any) {
    const index = this.tables.findIndex(t => t.id === id);
    if (index !== -1) {
      this.tables[index] = { ...this.tables[index], ...updates };
    }
    return { data: this.tables[index], error: null };
  }

  // Orders
  async getOrders() {
    return { data: this.orders, error: null };
  }

  async getOrder(id: string) {
    const order = this.orders.find(o => o.id === id);
    return { data: order, error: order ? null : new Error("Order not found") };
  }

  async createOrder(order: any) {
    const newOrder = { ...order, id: `order-${Date.now()}` };
    this.orders.unshift(newOrder);
    return { data: newOrder, error: null };
  }

  async updateOrder(id: string, updates: any) {
    const index = this.orders.findIndex(o => o.id === id);
    if (index !== -1) {
      this.orders[index] = { ...this.orders[index], ...updates };
    }
    return { data: this.orders[index], error: null };
  }

  // Order Items
  async getOrderItems(orderId: string) {
    const items = this.orderItems.filter(oi => oi.order_id === orderId);
    return { data: items, error: null };
  }

  async addOrderItem(item: any) {
    const newItem = { ...item, id: `oi-${Date.now()}` };
    this.orderItems.push(newItem);
    return { data: newItem, error: null };
  }

  async updateOrderItem(id: string, updates: any) {
    const index = this.orderItems.findIndex(oi => oi.id === id);
    if (index !== -1) {
      this.orderItems[index] = { ...this.orderItems[index], ...updates };
    }
    return { data: this.orderItems[index], error: null };
  }

  async deleteOrderItem(id: string) {
    this.orderItems = this.orderItems.filter(oi => oi.id !== id);
    return { data: null, error: null };
  }

  // Menu Items
  async getMenuItems() {
    return { data: this.menuItems, error: null };
  }

  async updateMenuItem(id: string, updates: any) {
    const index = this.menuItems.findIndex(m => m.id === id);
    if (index !== -1) {
      this.menuItems[index] = { ...this.menuItems[index], ...updates };
    }
    return { data: this.menuItems[index], error: null };
  }

  // Categories
  async getCategories() {
    return { data: this.categories, error: null };
  }

  // Reservations
  async getReservations(date?: string) {
    let reservations = this.reservations;
    if (date) {
      reservations = reservations.filter(r => r.reservation_date === date);
    }
    return { data: reservations, error: null };
  }

  async addReservation(reservation: any) {
    const newReservation = { ...reservation, id: `res-${Date.now()}` };
    this.reservations.push(newReservation);
    return { data: newReservation, error: null };
  }

  async updateReservation(id: string, updates: any) {
    const index = this.reservations.findIndex(r => r.id === id);
    if (index !== -1) {
      this.reservations[index] = { ...this.reservations[index], ...updates };
    }
    return { data: this.reservations[index], error: null };
  }

  // Settings
  async getSettings() {
    return { data: Object.entries(this.settings).map(([key, value]) => ({ key, value })), error: null };
  }

  async updateSetting(key: string, value: string) {
    this.settings[key as keyof typeof this.settings] = value;
    return { data: { key, value }, error: null };
  }

  // Payments
  async getPayments(orderId: string) {
    const payments = this.payments.filter(p => p.order_id === orderId);
    return { data: payments, error: null };
  }

  async addPayment(payment: any) {
    const newPayment = { ...payment, id: `pay-${Date.now()}`, created_at: new Date().toISOString() };
    this.payments.push(newPayment);
    return { data: newPayment, error: null };
  }

  // Inventory
  async getInventoryTransactions() {
    return { data: this.inventoryTransactions, error: null };
  }

  async addInventoryTransaction(transaction: any) {
    const newTransaction = { ...transaction, id: `trans-${Date.now()}`, created_at: new Date().toISOString() };
    this.inventoryTransactions.push(newTransaction);
    return { data: newTransaction, error: null };
  }
}

export const dummyDB = new DummyDatabase();

// Mock Supabase client
const mockSupabase = {
  from: (table: string) => {
    const db = dummyDB as any;
    
    return {
      select: (columns: string = "*") => {
        return {
          eq: (column: string, value: any) => {
            return {
              order: (column: string, { ascending = true } = {}) => {
                return db[`get${table.charAt(0).toUpperCase() + table.slice(1)}`]?.(value) || { data: [], error: null };
              },
              single: () => {
                if (table === "orders") return db.getOrder(value);
                return { data: null, error: null };
              },
            };
          },
          order: (column: string, { ascending = true } = {}) => {
            if (table === "restaurant_tables") return db.getTables();
            if (table === "orders") return db.getOrders();
            if (table === "menu_items") return db.getMenuItems();
            if (table === "categories") return db.getCategories();
            if (table === "reservations") return db.getReservations();
            if (table === "settings") return db.getSettings();
            if (table === "inventory_transactions") return db.getInventoryTransactions();
            return { data: [], error: null };
          },
          limit: (n: number) => ({ data: [], error: null }),
        };
      },
      insert: (data: any) => {
        if (table === "orders") return db.createOrder(data);
        if (table === "order_items") return db.addOrderItem(data);
        if (table === "reservations") return db.addReservation(data);
        if (table === "payments") return db.addPayment(data);
        if (table === "inventory_transactions") return db.addInventoryTransaction(data);
        return { data, error: null };
      },
      update: (updates: any) => ({
        eq: (column: string, value: any) => {
          if (table === "restaurant_tables") return db.updateTable(value, updates);
          if (table === "orders") return db.updateOrder(value, updates);
          if (table === "order_items") return db.updateOrderItem(value, updates);
          if (table === "menu_items") return db.updateMenuItem(value, updates);
          if (table === "reservations") return db.updateReservation(value, updates);
          if (table === "settings") return db.updateSetting(column, updates.value);
          return { data: null, error: null };
        },
      }),
      delete: () => ({
        eq: (column: string, value: any) => {
          if (table === "order_items") return db.deleteOrderItem(value);
          return { data: null, error: null };
        },
      }),
    };
  },
  // Mock channel for real-time subscriptions (does nothing in dummy mode)
  channel: (name: string) => ({
    on: (event: string, filter: any, callback: any) => ({
      subscribe: () => ({ unsubscribe: () => {} }),
    }),
    subscribe: () => ({ unsubscribe: () => {} }),
  }),
  removeChannel: (channel: any) => {},
  auth: {
    signInWithPassword: async ({ email, password }: { email: string; password: string }) => {
      const user = dummyUsers.find(u => u.email === email && u.password === password);
      if (user) {
        const sessionUser = { id: user.id, email: user.email, user_metadata: { full_name: user.full_name } };
        return { data: { user: sessionUser, session: { user: sessionUser } }, error: null };
      }
      return { data: null, error: { message: "Invalid email or password" } };
    },
    signUp: async ({ email, password, options }: any) => {
      const newUser = {
        id: `user-${Date.now()}`,
        email,
        password,
        full_name: options?.data?.full_name || "",
        role: "staff",
      };
      dummyUsers.push(newUser);
      const sessionUser = { id: newUser.id, email: newUser.email, user_metadata: { full_name: newUser.full_name } };
      return { data: { user: sessionUser }, error: null };
    },
    signOut: async () => ({ error: null }),
    getSession: async () => {
      const session = localStorage.getItem("pos_session");
      if (session) {
        const parsed = JSON.parse(session);
        return { data: { session: parsed }, error: null };
      }
      return { data: { session: null }, error: null };
    },
    onAuthStateChange: (callback: any) => {
      return { data: { subscription: { unsubscribe: () => {} } } };
    },
  },
};

// Export as supabase for compatibility
export { mockSupabase as supabase };
