export interface JacketColor {
  nameAr: string;
  nameEn: string;
  hex: string;
  imageUrl?: string;
}

export interface Category {
  id: number;
  nameAr: string;
  nameEn: string;
  slug: string;
  defaultSizes: string;
  displayOrder: number;
  jacketsCount: number;
}

export interface Jacket {
  id: number;
  modelCode: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  categoryId: number;
  categoryNameAr: string;
  categoryNameEn: string;
  categorySlug: string;
  piecesPerSeries: number;
  pricePerPiece: number;
  discountPercent: number;
  finalPricePerPiece: number;
  pricePerSeries: number;
  stockSeries: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  sizesRange: string;
  colors: JacketColor[];
  images: string[];
  fabricAr: string;
  fabricEn: string;
  season: string;
  isFeatured: boolean;
  isNewArrival: boolean;
  isActive: boolean;
  showPrice: boolean;
  viewsCount: number;
  clicksCount: number;
  cartAddsCount: number;
  orderedSeriesCount: number;
  createdAt: string;
}

export interface StoreSettings {
  id: number;
  brandNameAr: string;
  brandNameEn: string;
  logoUrl: string;
  logoDarkUrl: string;
  taglineAr: string;
  taglineEn: string;
  whatsAppNumber: string;
  currencyCode: string;
  currencySymbol: string;
  defaultPiecesPerSeries: number;
  showPricesPublicly: boolean;
  showAnnouncement: boolean;
  announcementAr: string;
  announcementEn: string;
  addressAr: string;
  addressEn: string;
  instagramUrl: string;
  facebookUrl: string;
  whatsAppChannelUrl: string;
  craftsmanshipImageUrl: string;
  craftsmanshipImagesJson?: string;
  isMaintenanceMode?: boolean;
  maintenanceMessageAr?: string;
  maintenanceMessageEn?: string;
}

export interface CartItem {
  jacket: Jacket;
  selectedColor: string;
  seriesCount: number;
}

export interface WholesaleOrderItem {
  id: number;
  jacketId: number;
  modelCode: string;
  jacketNameAr: string;
  jacketNameEn: string;
  selectedColor: string;
  seriesCount: number;
  piecesPerSeries: number;
  totalPieces: number;
  unitPricePerPiece: number;
  lineTotal: number;
}

export interface WholesaleOrder {
  id: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerCity: string;
  customerCountry: string;
  companyName: string;
  notes: string;
  status: string;
  couponCode?: string;
  subtotalAmount: number;
  discountAmount: number;
  totalAmount: number;
  totalSeries: number;
  totalPieces: number;
  source: string;
  whatsAppMessageText: string;
  adminNotes: string;
  createdAt: string;
  items: WholesaleOrderItem[];
}

export interface CustomerCrm {
  phoneKey: string;
  customerName: string;
  customerPhone: string;
  companyName: string;
  customerCity: string;
  customerCountry: string;
  totalInquiries: number;
  confirmedOrdersCount: number;
  totalSeriesBought: number;
  totalPiecesBought: number;
  totalSpent: number;
  isVip: boolean;
  lastOrderDate: string;
}

export interface Coupon {
  id: number;
  code: string;
  titleAr: string;
  titleEn: string;
  discountType: string;
  discountValue: number;
  minSeries: number;
  isActive: boolean;
  expiresAt?: string;
  usageCount: number;
}

export interface DashboardAnalytics {
  kpis: {
    totalPageViews: number;
    uniqueVisitors: number;
    totalJacketClicks: number;
    totalCartAdds: number;
    totalWhatsAppClicks: number;
    totalOrders: number;
    newOrdersCount: number;
    totalSeriesOrdered: number;
    totalPiecesOrdered: number;
    totalRevenue: number;
    totalActiveModels: number;
    lowStockCount: number;
  };
  dailyStats: {
    date: string;
    fullDate: string;
    visits: number;
    uniqueVisitors: number;
    clicks: number;
    cartAdds: number;
    whatsAppClicks: number;
    orders: number;
    revenue: number;
  }[];
  topRequestedJackets: {
    id: number;
    modelCode: string;
    nameAr: string;
    nameEn: string;
    viewsCount: number;
    clicksCount: number;
    cartAddsCount: number;
    orderedSeriesCount: number;
    stockSeries: number;
    pricePerPiece: number;
  }[];
  lowStockJackets: {
    id: number;
    modelCode: string;
    nameAr: string;
    nameEn: string;
    stockSeries: number;
    lowStockThreshold: number;
  }[];
  ordersByStatus: { status: string; count: number; totalAmount: number }[];
  deviceBreakdown: { device: string; count: number }[];
  recentVisitors?: {
    id: number;
    eventType: string;
    path: string;
    deviceType: string;
    ipAddress: string;
    sessionId: string;
    createdAt: string;
  }[];
}
