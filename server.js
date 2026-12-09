// server.ts
import dotenv from "dotenv";
import express from "express";
import fs3 from "fs";
import path3 from "path";
import { fileURLToPath as fileURLToPath2 } from "url";
import { GoogleGenAI as GoogleGenAI2, ThinkingLevel as ThinkingLevel2, Type } from "@google/genai";

// admin_page/server/adminRouter.ts
import crypto2 from "crypto";
import { Router } from "express";
import fs2 from "fs/promises";
import path2 from "path";

// admin_page/utils/formatters.ts
function toSlug(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function normalizeTextVN(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim();
}
function isSafeMediaOrLinkUrl(raw) {
  if (!raw || !raw.trim()) return true;
  const trimmed = raw.trim();
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}
function maskPhone(phone) {
  const digits = phone.trim();
  if (digits.length < 7) return digits;
  return `${digits.slice(0, 3)}****${digits.slice(-3)}`;
}

// admin_page/utils/permissions.ts
var ALL_PERMISSION_ACTIONS = [
  { id: "view", label: "Xem" },
  { id: "create", label: "T\u1EA1o m\u1EDBi" },
  { id: "edit", label: "Ch\u1EC9nh s\u1EEDa" },
  { id: "delete", label: "X\xF3a" },
  { id: "export", label: "Xu\u1EA5t file" },
  { id: "approve", label: "Ph\xEA duy\u1EC7t" }
];
var ADMIN_MODULE_LABELS = {
  dashboard: "T\u1ED5ng quan Dashboard",
  products: "S\u1EA3n ph\u1EA9m",
  categories: "Danh m\u1EE5c",
  brands: "Th\u01B0\u01A1ng hi\u1EC7u",
  orders: "\u0110\u01A1n h\xE0ng",
  customers: "Kh\xE1ch h\xE0ng",
  inventory: "Kho & T\u1ED3n kho",
  promotions: "Khuy\u1EBFn m\xE3i & \u0110\xE1nh gi\xE1",
  content: "N\u1ED9i dung Website",
  banners: "Qu\u1EA3n l\xFD Banner",
  articles: "B\xE0i vi\u1EBFt & Tin t\u1EE9c",
  video_reviews: "Video Review",
  seo: "Qu\u1EA3n l\xFD SEO",
  finance: "T\xE0i ch\xEDnh & K\u1EBF to\xE1n",
  analytics: "Truy c\u1EADp & Hi\u1EC7u qu\u1EA3",
  reports: "B\xE1o c\xE1o t\u1ED5ng h\u1EE3p",
  employees: "Nh\xE2n vi\xEAn & Ph\xE2n quy\u1EC1n",
  activity_logs: "Nh\u1EADt k\xFD ho\u1EA1t \u0111\u1ED9ng",
  settings: "C\xE0i \u0111\u1EB7t h\u1EC7 th\u1ED1ng"
};
var FULL_PERMS = ["view", "create", "edit", "delete", "export", "approve"];
var VIEW_CREATE_EDIT = ["view", "create", "edit"];
var VIEW_EDIT = ["view", "edit"];
var VIEW_EXPORT = ["view", "export"];
var DEFAULT_ROLE_MATRICES = {
  super_admin: {
    dashboard: FULL_PERMS,
    products: FULL_PERMS,
    categories: FULL_PERMS,
    brands: FULL_PERMS,
    orders: FULL_PERMS,
    customers: FULL_PERMS,
    inventory: FULL_PERMS,
    promotions: FULL_PERMS,
    content: FULL_PERMS,
    banners: FULL_PERMS,
    articles: FULL_PERMS,
    video_reviews: FULL_PERMS,
    seo: FULL_PERMS,
    finance: FULL_PERMS,
    analytics: FULL_PERMS,
    reports: FULL_PERMS,
    employees: FULL_PERMS,
    activity_logs: FULL_PERMS,
    settings: FULL_PERMS
  },
  store_owner: {
    dashboard: ["view", "export"],
    products: FULL_PERMS,
    categories: FULL_PERMS,
    brands: FULL_PERMS,
    orders: FULL_PERMS,
    customers: FULL_PERMS,
    inventory: FULL_PERMS,
    promotions: FULL_PERMS,
    content: FULL_PERMS,
    banners: FULL_PERMS,
    articles: FULL_PERMS,
    video_reviews: FULL_PERMS,
    seo: FULL_PERMS,
    finance: FULL_PERMS,
    analytics: ["view", "export"],
    reports: ["view", "export", "approve"],
    employees: ["view", "create", "edit", "approve"],
    activity_logs: ["view", "export"],
    settings: ["view", "edit"]
  },
  accountant: {
    dashboard: ["view", "export"],
    products: ["view", "export"],
    categories: ["view"],
    brands: ["view"],
    orders: ["view", "export", "approve"],
    customers: ["view", "export"],
    inventory: ["view", "export"],
    promotions: ["view"],
    content: [],
    banners: [],
    articles: [],
    video_reviews: [],
    seo: [],
    finance: ["view", "create", "edit", "export", "approve"],
    analytics: ["view"],
    reports: ["view", "export", "approve"],
    employees: [],
    activity_logs: ["view"],
    settings: []
  },
  store_manager: {
    dashboard: ["view", "export"],
    products: ["view", "create", "edit", "export", "approve"],
    categories: ["view", "create", "edit"],
    brands: ["view", "create", "edit"],
    orders: ["view", "create", "edit", "export", "approve"],
    customers: ["view", "create", "edit", "export"],
    inventory: ["view", "create", "edit", "export", "approve"],
    promotions: ["view", "create", "edit", "approve"],
    content: ["view", "edit"],
    banners: ["view", "create", "edit"],
    articles: ["view", "create", "edit"],
    video_reviews: ["view", "create", "edit"],
    seo: ["view", "edit"],
    finance: ["view"],
    analytics: ["view"],
    reports: ["view", "export"],
    employees: ["view"],
    activity_logs: ["view"],
    settings: ["view"]
  },
  sales_staff: {
    dashboard: ["view"],
    products: ["view"],
    categories: ["view"],
    brands: ["view"],
    orders: VIEW_CREATE_EDIT,
    customers: VIEW_CREATE_EDIT,
    inventory: ["view"],
    promotions: ["view"],
    content: [],
    banners: [],
    articles: [],
    video_reviews: [],
    seo: [],
    finance: [],
    analytics: [],
    reports: [],
    employees: [],
    activity_logs: [],
    settings: []
  },
  content_seo: {
    dashboard: ["view"],
    products: VIEW_EDIT,
    categories: VIEW_CREATE_EDIT,
    brands: VIEW_CREATE_EDIT,
    orders: [],
    customers: [],
    inventory: [],
    promotions: VIEW_CREATE_EDIT,
    content: ["view", "create", "edit", "approve"],
    banners: ["view", "create", "edit", "approve"],
    articles: ["view", "create", "edit", "approve"],
    video_reviews: ["view", "create", "edit", "approve"],
    seo: ["view", "create", "edit", "export"],
    finance: [],
    analytics: VIEW_EXPORT,
    reports: [],
    employees: [],
    activity_logs: [],
    settings: []
  }
};
function resolveEffectivePermissions(roleId, customPermissions) {
  const base = DEFAULT_ROLE_MATRICES[roleId];
  const merged = {};
  Object.keys(ADMIN_MODULE_LABELS).forEach((mod) => {
    merged[mod] = customPermissions?.[mod] ? [...customPermissions[mod]] : [...base[mod]];
  });
  return merged;
}
function hasPermission(permissions, moduleId, action) {
  if (!permissions) return false;
  return Array.isArray(permissions[moduleId]) && permissions[moduleId].includes(action);
}

// admin_page/server/adminAuth.ts
import crypto from "crypto";

// admin_page/server/adminStore.ts
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

// src/data/categories.ts
var FEATURED_8_BRANDS = [
  "Makita",
  "Total",
  "DCK",
  "Dekton",
  "Hukan",
  "Bosch",
  "Milwaukee",
  "DeWalt"
];
var STORE_CATEGORIES = [
  {
    id: "mua-sam-theo-thuong-hieu",
    name: "Mua s\u1EAFm theo th\u01B0\u01A1ng hi\u1EC7u",
    shortName: "Theo th\u01B0\u01A1ng hi\u1EC7u",
    description: "\u0110\u1EA1i l\xFD \u1EE7y quy\u1EC1n ch\xEDnh h\xE3ng Makita, Total, DCK, Dekton, Hukan, Bosch, Milwaukee, DeWalt.",
    visualKind: "brand",
    subGroups: [
      {
        title: "Th\u01B0\u01A1ng hi\u1EC7u Nh\u1EADt & \u0110\u1EE9c & M\u1EF9",
        items: [
          { label: "Makita Nh\u1EADt B\u1EA3n", keyword: "Makita", visualKind: "drill" },
          { label: "Bosch \u0110\u1EE9c ch\xEDnh h\xE3ng", keyword: "Bosch", visualKind: "laser" },
          { label: "Milwaukee c\xF4ng ngh\u1EC7 M\u1EF9", keyword: "Milwaukee", visualKind: "drill" },
          { label: "DeWalt M\u1EF9 b\u1EC1n b\u1EC9", keyword: "DeWalt", visualKind: "battery" }
        ]
      },
      {
        title: "Th\u01B0\u01A1ng hi\u1EC7u ph\u1ED5 th\xF4ng & c\xF4ng tr\xECnh",
        items: [
          { label: "Total \u0111a d\u1EE5ng gi\xE1 t\u1ED1t", keyword: "Total", visualKind: "handtools" },
          { label: "DCK chuy\xEAn c\xF4ng tr\xECnh", keyword: "DCK", visualKind: "grinder" },
          { label: "Dekton chuy\xEAn r\u1EEDa xe & pin", keyword: "Dekton", visualKind: "washer" },
          { label: "Hukan pin kh\u1ECFe ti\u1EBFt ki\u1EC7m", keyword: "Hukan", visualKind: "drill" }
        ]
      }
    ],
    featuredBrands: ["Makita", "Total", "DCK", "Dekton"],
    priceBrackets: [
      { label: "D\u01B0\u1EDBi 1 tri\u1EC7u", min: 0, max: 1e6 },
      { label: "T\u1EEB 1 - 3 tri\u1EC7u", min: 1e6, max: 3e6 },
      { label: "T\u1EEB 3 - 6 tri\u1EC7u", min: 3e6, max: 6e6 }
    ]
  },
  {
    id: "may-han-phu-kien",
    name: "M\xE1y h\xE0n & Ph\u1EE5 ki\u1EC7n",
    shortName: "M\xE1y h\xE0n",
    description: "M\xE1y h\xE0n que Inverter, m\xE1y h\xE0n MIG kh\xF4ng kh\xED, k\xECm h\xE0n v\xE0 m\u1EB7t n\u1EA1 h\xE0n t\u1EF1 \u0111\u1ED9ng t\u1ED1i.",
    visualKind: "welder",
    subGroups: [
      {
        title: "M\xE1y h\xE0n \u0111i\u1EC7n t\u1EED",
        items: [
          { label: "M\xE1y h\xE0n que Mini 200A", subCategory: "M\xE1y h\xE0n que", visualKind: "welder" },
          { label: "M\xE1y h\xE0n MIG kh\xF4ng d\xF9ng kh\xED", subCategory: "M\xE1y h\xE0n MIG", visualKind: "welder" },
          { label: "M\xE1y h\xE0n \u0111a ch\u1EE9c n\u0103ng, CO2 & H\xE0n nh\u1EF1a", subCategory: "M\xE1y h\xE0n \u0111a n\u0103ng & Chuy\xEAn d\u1EE5ng", visualKind: "welder" }
        ]
      },
      {
        title: "Ph\u1EE5 ki\u1EC7n & B\u1EA3o h\u1ED9 h\xE0n",
        items: [
          { label: "M\u1EB7t n\u1EA1 h\xE0n t\u1EF1 \u0111\u1ED9ng t\u1ED1i", keyword: "h\xE0n", visualKind: "safety" },
          { label: "Ke g\xF3c, K\xECm c\xE1p, Que/D\xE2y h\xE0n & \u0110\u1ED3ng h\u1ED3 Argon/CO2", subCategory: "Ph\u1EE5 ki\u1EC7n h\xE0n", visualKind: "handtools" }
        ]
      }
    ],
    featuredBrands: ["Jasic", "Dekton", "Total", "Hukan"],
    priceBrackets: [
      { label: "T\u1EEB 1 - 3 tri\u1EC7u", min: 1e6, max: 3e6 },
      { label: "T\u1EEB 3 - 6 tri\u1EC7u", min: 3e6, max: 6e6 }
    ]
  },
  {
    id: "dung-cu-dung-pin",
    name: "D\u1EE5ng c\u1EE5 d\xF9ng pin",
    shortName: "D\u1EE5ng c\u1EE5 pin",
    description: "M\xE1y khoan pin 12V-20V, m\xE1y si\u1EBFt bu l\xF4ng, m\xE1y m\xE0i pin v\xE0 h\u1EC7 sinh th\xE1i pin s\u1EA1c Li-Ion.",
    visualKind: "battery",
    subGroups: [
      {
        title: "M\xE1y khoan & Si\u1EBFt bu l\xF4ng pin",
        items: [
          { label: "Khoan pin kh\xF4ng ch\u1ED5i than 18V", subCategory: "Khoan pin kh\xF4ng ch\u1ED5i than", visualKind: "drill" },
          { label: "Khoan pin 12V nh\u1ECF g\u1ECDn", keyword: "12V", visualKind: "drill" },
          { label: "M\xE1y si\u1EBFt bu l\xF4ng d\xF9ng pin", keyword: "Hukan", visualKind: "drill" }
        ]
      },
      {
        title: "Pin & B\u1ED9 s\u1EA1c ch\xEDnh h\xE3ng",
        items: [
          { label: "Pin Lithium 18V / 21V dung l\u01B0\u1EE3ng cao", subCategory: "Pin & S\u1EA1c", visualKind: "battery" },
          { label: "B\u1ED9 s\u1EA1c nhanh ch\u1ED1ng chai pin", subCategory: "Pin & S\u1EA1c", visualKind: "battery" }
        ]
      }
    ],
    featuredBrands: ["Milwaukee", "DeWalt", "Hukan", "Makita"],
    priceBrackets: [
      { label: "T\u1EEB 1 - 3 tri\u1EC7u", min: 1e6, max: 3e6 },
      { label: "T\u1EEB 3 - 6 tri\u1EC7u", min: 3e6, max: 6e6 },
      { label: "Tr\xEAn 6 tri\u1EC7u", min: 6e6, max: null }
    ]
  },
  {
    id: "dung-cu-dung-dien",
    name: "D\u1EE5ng c\u1EE5 d\xF9ng \u0111i\u1EC7n",
    shortName: "D\u1EE5ng c\u1EE5 \u0111i\u1EC7n",
    description: "M\xE1y khoan \u0111\u1ED9ng l\u1EF1c, khoan b\xEA t\xF4ng SDS, m\xE1y m\xE0i g\xF3c 100mm v\xE0 m\xE1y c\u01B0a \u0111\u0129a 220V.",
    visualKind: "drill",
    subGroups: [
      {
        title: "Khoan, C\u1EAFt, C\u01B0a & Motor 220V/380V",
        items: [
          { label: "Motor \u0111i\u1EC7n 1 pha & 3 pha (1.5KW - 5HP)", subCategory: "Motor \u0111i\u1EC7n 1 pha & 3 pha", visualKind: "generator" },
          { label: "M\xE1y khoan b\xE0n, Khoan t\u1EEB & R\xFAt l\xF5i b\xEA t\xF4ng", subCategory: "M\xE1y khoan chuy\xEAn d\u1EE5ng", visualKind: "drill" },
          { label: "M\xE1y c\u1EAFt r\xE3nh t\u01B0\u1EDDng, C\u1EAFt nh\xF4m, G\u1EA1ch & T\xF4n", subCategory: "M\xE1y c\u1EAFt chuy\xEAn d\u1EE5ng", visualKind: "chop-saw" },
          { label: "M\xE1y t\u1EDDi \u0111i\u1EC7n & Pa l\u0103ng x\xEDch n\xE2ng \u0111\u1EE1", subCategory: "M\xE1y t\u1EDDi \u0111i\u1EC7n & Thi\u1EBFt b\u1ECB n\xE2ng \u0111\u1EE1", visualKind: "generator" }
        ]
      },
      {
        title: "M\xE0i, \u0110\xE1nh b\xF3ng, Ch\xE0 nh\xE1m, C\u01B0a & Phay",
        items: [
          { label: "M\xE1y m\xE0i g\xF3c, M\xE0i 2 \u0111\xE1 & M\xE0i khu\xF4n th\u1EB3ng", subCategory: "M\xE1y m\xE0i chuy\xEAn d\u1EE5ng", visualKind: "grinder" },
          { label: "M\xE1y \u0111\xE1nh b\xF3ng, Ch\xE0 nh\xE1m & M\xE1y b\xE0o g\u1ED7", subCategory: "M\xE1y \u0111\xE1nh b\xF3ng, Ch\xE0 nh\xE1m & B\xE0o", visualKind: "grinder" },
          { label: "M\xE1y c\u01B0a \u0111\u0129a/l\u1ECDng/ki\u1EBFm & M\xE1y phay g\u1ED7 CNC", subCategory: "M\xE1y c\u01B0a & M\xE1y phay \u0111i\u1EC7n", visualKind: "saw" },
          { label: "L\u01B0\u1EE1i c\u1EAFt nh\xF4m, \u0110\xE1, G\u1EA1ch, B\xEA t\xF4ng & Nh\xE1m x\u1EBFp", subCategory: "Ph\u1EE5 ki\u1EC7n m\xE1y m\xE0i & L\u01B0\u1EE1i c\u1EAFt", visualKind: "grinder" }
        ]
      }
    ],
    featuredBrands: ["Makita", "Bosch", "DCK", "Total"],
    priceBrackets: [
      { label: "D\u01B0\u1EDBi 1 tri\u1EC7u", min: 0, max: 1e6 },
      { label: "T\u1EEB 1 - 3 tri\u1EC7u", min: 1e6, max: 3e6 },
      { label: "T\u1EEB 3 - 6 tri\u1EC7u", min: 3e6, max: 6e6 }
    ]
  },
  {
    id: "dung-cu-cam-tay",
    name: "D\u1EE5ng c\u1EE5 c\u1EA7m tay",
    shortName: "\u0110\u1ED3 ngh\u1EC1 c\u1EA7m tay",
    description: "B\u1ED9 tu\xFDp c\u1EDD l\xEA, d\u1EE5ng c\u1EE5 c\u01A1 kh\xED, thi\u1EBFt b\u1ECB b\u1EA3o qu\u1EA3n, xe \u0111\u1EA9y h\xE0ng, \u0111inh v\xEDt, d\u1EE5ng c\u1EE5 c\u1EAFt v\xE0 s\u1EEDa ch\u1EEFa.",
    visualKind: "handtools",
    subGroups: [
      {
        title: "B\u1EA3o qu\u1EA3n, Xe \u0111\u1EA9y, B\u1ED9 d\u1EE5ng c\u1EE5 & C\u01A1 kh\xED",
        items: [
          { label: "Xe \u0111\u1EA9y, T\u1EE7, T\xFAi & K\u1EC7 \u0111\u1EF1ng \u0111\u1ED3 ngh\u1EC1", subCategory: "Thi\u1EBFt b\u1ECB b\u1EA3o qu\u1EA3n \u0111\u1ED3 ngh\u1EC1", visualKind: "handtools" },
          { label: "B\u1ED9 d\u1EE5ng c\u1EE5 \u0111a n\u0103ng, C\u01A1 kh\xED, \u0110i\u1EC7n & Tua v\xEDt", subCategory: "B\u1ED9 d\u1EE5ng c\u1EE5 s\u1EEDa ch\u1EEFa", visualKind: "handtools" },
          { label: "C\u1EA7n si\u1EBFt, C\u1EDD l\xEA, M\u1ECF l\u1EBFt, \xCA t\xF4, C\u1EA3o & \u0110e c\u01A1 kh\xED", subCategory: "D\u1EE5ng c\u1EE5 c\u01A1 kh\xED", visualKind: "handtools" },
          { label: "Xe \u0111\u1EA9y h\xE0ng, Xe r\xF9a & Xe n\xE2ng, K\xEDch th\u1EE7y l\u1EF1c", subCategory: "Xe \u0111\u1EA9y h\xE0ng & Xe r\xF9a", visualKind: "ladder" }
        ]
      },
      {
        title: "D\u1EE5ng c\u1EE5 c\u1EAFt, \u0110inh v\xEDt, Taro & T\u1ED5ng h\u1EE3p",
        items: [
          { label: "K\xE9o c\u1EAFt c\xE0nh/t\xF4n, C\u01B0a s\u1EAFt/g\u1ED7 & Dao c\u1EAFt \u1ED1ng", subCategory: "D\u1EE5ng c\u1EE5 c\u1EAFt c\u1EA7m tay", visualKind: "handtools" },
          { label: "\u0110inh c\xF4ng nghi\u1EC7p, V\xEDt t\xF4n/g\u1ED7, T\u1EAFc k\xEA & Bu l\xF4ng", subCategory: "\u0110inh v\xEDt, \u1ED0c v\xEDt & T\u1EAFc k\xEA", visualKind: "handtools" },
          { label: "B\u1ED9 Taro ren, M\u0169i phay, \u0110\u1ED9t l\u1ED7 & S\xFAng b\u1EAFn keo", subCategory: "D\u1EE5ng c\u1EE5 taro ren", visualKind: "handtools" },
          { label: "B\xFAa, K\xECm, B\xFAt th\u1EED \u0111i\u1EC7n, Bay & B\xE0n c\u1EAFt g\u1EA1ch", subCategory: "D\u1EE5ng c\u1EE5 c\u1EA7m tay t\u1ED5ng h\u1EE3p", visualKind: "handtools" }
        ]
      }
    ],
    featuredBrands: ["Total", "Stanley", "Milwaukee", "Makita"],
    priceBrackets: [
      { label: "D\u01B0\u1EDBi 1 tri\u1EC7u", min: 0, max: 1e6 },
      { label: "T\u1EEB 1 - 3 tri\u1EC7u", min: 1e6, max: 3e6 }
    ]
  },
  {
    id: "dung-cu-khi-nen",
    name: "D\u1EE5ng c\u1EE5 kh\xED n\xE9n",
    shortName: "Kh\xED n\xE9n",
    description: "M\xE1y n\xE9n kh\xED kh\xF4ng d\u1EA7u gi\u1EA3m \xE2m 30L-50L, s\xFAng x\xEC kh\xF4, d\xE2y h\u01A1i v\xE0 s\xFAng b\u1EAFn \u0111inh.",
    visualKind: "compressor",
    subGroups: [
      {
        title: "M\xE1y n\xE9n kh\xED s\u1EA1ch \xEAm \xE1i",
        items: [
          { label: "M\xE1y n\xE9n kh\xED kh\xF4ng d\u1EA7u gi\u1EA3m \xE2m 30L", subCategory: "M\xE1y n\xE9n kh\xED", visualKind: "compressor" },
          { label: "D\xE2y h\u01A1i xo\u1EAFn & S\xFAng b\u01A1m l\u1ED1p \u0111\u1ED3ng h\u1ED3", keyword: "n\xE9n kh\xED", visualKind: "compressor" }
        ]
      }
    ],
    featuredBrands: ["Dekton", "Total", "DCK", "Bosch"],
    priceBrackets: [
      { label: "T\u1EEB 1 - 3 tri\u1EC7u", min: 1e6, max: 3e6 },
      { label: "T\u1EEB 3 - 6 tri\u1EC7u", min: 3e6, max: 6e6 }
    ]
  },
  {
    id: "may-rua-ap-luc",
    name: "M\xE1y r\u1EEDa \xE1p l\u1EF1c",
    shortName: "M\xE1y r\u1EEDa xe",
    description: "M\xE1y x\u1ECBt r\u1EEDa cao \xE1p ch\u1EC9nh \xE1p motor c\u1EA3m \u1EE9ng t\u1EEB l\xF5i \u0111\u1ED3ng \xEAm \xE1i, b\u1EC1n b\u1EC9.",
    visualKind: "washer",
    subGroups: [
      {
        title: "M\xE1y r\u1EEDa xe gia \u0111\xECnh & ti\u1EC7m",
        items: [
          { label: "M\xE1y r\u1EEDa xe ch\u1EC9nh \xE1p 2800W", subCategory: "M\xE1y r\u1EEDa xe cao \xE1p", visualKind: "washer" },
          { label: "D\xE2y x\u1ECBt l\xF5i th\xE9p & B\xECnh b\u1ECDt tuy\u1EBFt", keyword: "r\u1EEDa xe", visualKind: "washer" }
        ]
      }
    ],
    featuredBrands: ["Dekton", "Bosch", "Total", "Hukan"],
    priceBrackets: [
      { label: "T\u1EEB 1 - 3 tri\u1EC7u", min: 1e6, max: 3e6 },
      { label: "T\u1EEB 3 - 6 tri\u1EC7u", min: 3e6, max: 6e6 }
    ]
  },
  {
    id: "may-phat-dien",
    name: "M\xE1y ph\xE1t \u0111i\u1EC7n",
    shortName: "M\xE1y ph\xE1t \u0111i\u1EC7n",
    description: "M\xE1y ph\xE1t \u0111i\u1EC7n gia \u0111\xECnh ch\u1EA1y x\u0103ng Inverter ch\u1ED1ng \u1ED3n, ti\u1EBFt ki\u1EC7m nhi\xEAn li\u1EC7u.",
    visualKind: "generator",
    subGroups: [
      {
        title: "D\xF2ng m\xE1y ph\xE1t \u0111i\u1EC7n d\xE2n d\u1EE5ng",
        items: [
          { label: "M\xE1y ph\xE1t \u0111i\u1EC7n Inverter 2.2KW si\xEAu \xEAm", subCategory: "M\xE1y ph\xE1t \u0111i\u1EC7n", visualKind: "generator" },
          { label: "M\xE1y ph\xE1t \u0111i\u1EC7n c\xF4ng tr\xECnh 3.5KW - 5KW", keyword: "ph\xE1t \u0111i\u1EC7n", visualKind: "generator" }
        ]
      }
    ],
    featuredBrands: ["Total", "Dekton", "Makita"],
    priceBrackets: [
      { label: "Tr\xEAn 6 tri\u1EC7u", min: 6e6, max: null }
    ]
  },
  {
    id: "may-can-bang-laser",
    name: "M\xE1y c\xE2n b\u1EB1ng laser",
    shortName: "C\xE2n b\u1EB1ng Laser",
    description: "M\xE1y c\xE2n m\u1EF1c laser 12 tia xanh 3D si\xEAu s\xE1ng d\xF9ng trong nh\xE0 v\xE0 ngo\xE0i tr\u1EDDi.",
    visualKind: "laser",
    subGroups: [
      {
        title: "M\xE1y c\xE2n b\u1EB1ng tia xanh 3D",
        items: [
          { label: "M\xE1y Laser 12 tia xanh t\u1EF1 c\xE2n b\u1EB1ng", subCategory: "M\xE1y laser tia xanh", visualKind: "laser" },
          { label: "Ch\xE2n nh\xF4m 1.5m & \u0110\u1EBF h\xEDt nam ch\xE2m", keyword: "laser", visualKind: "laser" }
        ]
      }
    ],
    featuredBrands: ["Akuza", "Bosch", "Hukan", "Makita"],
    priceBrackets: [
      { label: "T\u1EEB 1 - 3 tri\u1EC7u", min: 1e6, max: 3e6 },
      { label: "T\u1EEB 3 - 6 tri\u1EC7u", min: 3e6, max: 6e6 }
    ]
  },
  {
    id: "thiet-bi-kiem-tra-do-luong",
    name: "Thi\u1EBFt b\u1ECB ki\u1EC3m tra - \u0111o l\u01B0\u1EDDng",
    shortName: "\u0110o l\u01B0\u1EDDng",
    description: "Th\u01B0\u1EDBc \u0111o kho\u1EA3ng c\xE1ch laser 50m, ampe k\xECm \u0111o d\xF2ng, b\xFAt th\u1EED \u0111i\u1EC7n th\xF4ng minh.",
    visualKind: "laser",
    subGroups: [
      {
        title: "\u0110o kho\u1EA3ng c\xE1ch, C\u01A1 kh\xED & M\xF4i tr\u01B0\u1EDDng",
        items: [
          { label: "Th\u01B0\u1EDBc \u0111o kho\u1EA3ng c\xE1ch laser 50m", subCategory: "Th\u01B0\u1EDBc \u0111o laser", visualKind: "laser" },
          { label: "\u0110o \u0111\u1ED9 \u1EA9m, D\xF2 kh\xED gas, \xC2m thanh, \xC1nh s\xE1ng & Gi\xF3", subCategory: "Thi\u1EBFt b\u1ECB \u0111o k\u1EF9 thu\u1EADt", visualKind: "laser" },
          { label: "Th\u01B0\u1EDBc k\u1EB9p, Panme, \u0110\u1ED3ng h\u1ED3 so, \u0110o l\u1ED7 & D\u01B0\u1EE1ng \u0111o", subCategory: "Th\u01B0\u1EDBc k\u1EB9p, Panme & \u0110\u1ED3ng h\u1ED3 so", visualKind: "handtools" },
          { label: "Th\u01B0\u1EDBc th\u1EE7y, Ke vu\xF4ng, Th\u01B0\u1EDBc cu\u1ED9n & Xe \u0111\u1EA9y \u0111o \u0111\u01B0\u1EDDng", subCategory: "Th\u01B0\u1EDBc \u0111o x\xE2y d\u1EF1ng & C\u01A1 kh\xED", visualKind: "handtools" }
        ]
      },
      {
        title: "Thi\u1EBFt b\u1ECB \u0111o \u0111i\u1EC7n chuy\xEAn d\u1EE5ng",
        items: [
          { label: "\u0110\u1ED3ng h\u1ED3 v\u1EA1n n\u0103ng, Ampe k\xECm & M\xE1y th\u1EED \u0111i\u1EC7n \xE1p", subCategory: "Thi\u1EBFt b\u1ECB \u0111o \u0111i\u1EC7n", visualKind: "laser" },
          { label: "M\xE1y \u0111o \u0111i\u1EC7n tr\u1EDF c\xE1ch \u0111i\u1EC7n & \u0110i\u1EC7n tr\u1EDF \u0111\u1EA5t", subCategory: "Thi\u1EBFt b\u1ECB \u0111o \u0111i\u1EC7n", visualKind: "laser" }
        ]
      }
    ],
    featuredBrands: ["Bosch", "Total", "Milwaukee"],
    priceBrackets: [
      { label: "T\u1EEB 1 - 3 tri\u1EC7u", min: 1e6, max: 3e6 },
      { label: "T\u1EEB 3 - 6 tri\u1EC7u", min: 3e6, max: 6e6 }
    ]
  },
  {
    id: "thang",
    name: "Thang",
    shortName: "Thang nh\xF4m",
    description: "Thang nh\xF4m r\xFAt \u0111\xF4i ch\u1EEF A, thang gh\u1EBF b\u1EA3n to, thang g\u1EA5p 4 \u0111o\u1EA1n, thang c\xE1ch \u0111i\u1EC7n v\xE0 thang d\xE2y tho\xE1t hi\u1EC3m.",
    visualKind: "ladder",
    subGroups: [
      {
        title: "Thang nh\xF4m gia \u0111\xECnh & c\xF4ng tr\xECnh",
        items: [
          { label: "Thang nh\xF4m r\xFAt \u0111\xF4i ch\u1EEF A 4.4m", subCategory: "Thang nh\xF4m r\xFAt", visualKind: "ladder" },
          { label: "Thang nh\xF4m gh\u1EBF 2\u20136 b\u1EADc tay v\u1ECBn an to\xE0n", subCategory: "Thang nh\xF4m gh\u1EBF", visualKind: "ladder" },
          { label: "Thang r\xFAt \u0111\u01A1n, G\u1EA5p 4 \u0111o\u1EA1n, C\xE1ch \u0111i\u1EC7n & Tho\xE1t hi\u1EC3m", subCategory: "Thang c\xF4ng tr\xECnh, C\xE1ch \u0111i\u1EC7n & Tho\xE1t hi\u1EC3m", visualKind: "ladder" }
        ]
      }
    ],
    featuredBrands: ["Nikawa", "Stanley", "Total"],
    priceBrackets: [
      { label: "T\u1EEB 1 - 3 tri\u1EC7u", min: 1e6, max: 3e6 },
      { label: "T\u1EEB 3 - 6 tri\u1EC7u", min: 3e6, max: 6e6 }
    ]
  },
  {
    id: "bao-ho-lao-dong",
    name: "B\u1EA3o h\u1ED9 lao \u0111\u1ED9ng",
    shortName: "B\u1EA3o h\u1ED9 lao \u0111\u1ED9ng",
    description: "K\xEDnh ch\u1EAFn b\u1EE5i, g\u0103ng tay, gi\xE0y m\u0169i th\xE9p, n\xF3n b\u1EA3o h\u1ED9, kh\u1EA9u trang m\u1EB7t n\u1EA1 v\xE0 d\u1EE5ng c\u1EE5 c\xE1ch \u0111i\u1EC7n.",
    visualKind: "safety",
    subGroups: [
      {
        title: "Trang b\u1ECB an to\xE0n & C\xE1ch \u0111i\u1EC7n",
        items: [
          { label: "Gi\xE0y b\u1EA3o h\u1ED9, N\xF3n, K\xEDnh, G\u0103ng tay & M\u1EB7t n\u1EA1", subCategory: "B\u1EA3o h\u1ED9 c\xE1 nh\xE2n", visualKind: "safety" },
          { label: "G\u0103ng tay, \u1EE6ng, S\xE0o & Gh\u1EBF c\xE1ch \u0111i\u1EC7n 10-35kV", subCategory: "D\u1EE5ng c\u1EE5 c\xE1ch \u0111i\u1EC7n", visualKind: "safety" }
        ]
      }
    ],
    featuredBrands: ["Total", "Milwaukee", "Stanley"],
    priceBrackets: [
      { label: "D\u01B0\u1EDBi 1 tri\u1EC7u", min: 0, max: 1e6 }
    ]
  }
];

// src/data/imageAssets.ts
var PUBLIC_IMAGES = {
  heroWorkshop: "/assets/images/hero_power_tools_workshop_1796048679878.jpg",
  angleGrinder: "/assets/images/product_angle_grinder_1796048679713.jpg",
  cordlessDrill: "/assets/images/product_cordless_drill_1796048679613.jpg",
  handToolSet: "/assets/images/product_hand_tool_set_1796048681253.jpg",
  laserLevel: "/assets/images/product_laser_level_1796048680399.jpg",
  pressureWasher: "/assets/images/product_pressure_washer_1796048680528.jpg"
};

// src/data/extendedProducts.ts
var EXTENDED_PRODUCTS = [
  // ================= COMBO GIÁ TỐT =================
  {
    id: "cb-makita-01",
    slug: "combo-khoan-pin-va-siet-vit-makita-dlx2131",
    sku: "CB-MK-DLX2131",
    name: "Combo 2 m\xE1y Makita DHP482 + DTD152 (Khoan & B\u1EAFt v\xEDt + 2 Pin 3.0Ah)",
    brand: "Makita",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Khoan pin kh\xF4ng ch\u1ED5i than",
    powerSource: "pin",
    visualKind: "drill",
    price: 549e4,
    originalPrice: 645e4,
    rating: 4.9,
    reviewCount: 168,
    viewCount: 3820,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Makita Nh\u1EADt B\u1EA3n",
    inStock: true,
    statusLabel: "Combo ti\u1EBFt ki\u1EC7m 15%",
    shortSummary: "B\u1ED9 \u0111\xF4i khoan t\u01B0\u1EDDng & b\u1EAFn v\xEDt 18V k\xE8m 2 pin 3.0Ah, s\u1EA1c nhanh DC18RC v\xE0 t\xFAi x\xE1ch.",
    description: "Combo c\xF4ng tr\xECnh t\u1ED1i \u01B0u cho th\u1EE3 \u0111i\u1EC7n l\u1EA1nh, n\u1ED9i th\u1EA5t v\xE0 l\u1EAFp r\xE1p chuy\xEAn nghi\u1EC7p v\u1EDBi 2 th\xE2n m\xE1y b\u1EC1n b\u1EC9 h\u1EC7 18V LXT.",
    colorName: "Xanh Ng\u1ECDc Makita",
    colorHex: "#0D9488",
    versionLabel: "Combo 2 M\xE1y + 2 Pin 3.0Ah",
    featuredGroup: "may-khoan-pin",
    isCombo: true,
    isDailyDeal: true,
    showcaseTag: "Makita",
    highlights: { powerOrVoltage: "Pin 18V LXT", performance: "Khoan 62Nm \xB7 V\xEDt 165Nm", weight: "3.2 kg (c\u1EA3 b\u1ED9)" },
    specs: [
      { label: "Th\u01B0\u01A1ng hi\u1EC7u", value: "Makita" },
      { label: "Pin \u0111i k\xE8m", value: "2 Pin 18V 3.0Ah BL1830B + S\u1EA1c DC18RC" },
      { label: "B\u1EA3o h\xE0nh", value: "12 th\xE1ng ch\xEDnh h\xE3ng" }
    ],
    variants: [
      { id: "cb-makita-01-3a", label: "B\u1ED9 2 Pin 3.0Ah + T\xFAi v\u1EA3i Makita", price: 549e4, originalPrice: 645e4, inStock: true, sku: "CB-MK-3A", colorName: "Xanh Ng\u1ECDc", colorHex: "#0D9488" },
      { id: "cb-makita-01-5a", label: "B\u1ED9 n\xE2ng c\u1EA5p 2 Pin 5.0Ah + Th\xF9ng Makpac", price: 669e4, originalPrice: 779e4, inStock: true, sku: "CB-MK-5A", colorName: "\u0110en X\xE1m (Phi\xEAn b\u1EA3n \u0110\u1EB7c bi\u1EC7t)", colorHex: "#18181B" }
    ],
    recommendedFor: "Th\u1EE3 \u0111i\u1EC7n l\u1EA1nh, l\u1EAFp \u0111\u1EB7t nh\xF4m k\xEDnh, thi c\xF4ng t\u1EE7 b\u1EBFp & n\u1ED9i th\u1EA5t"
  },
  {
    id: "cb-dekton-01",
    slug: "combo-khoan-mai-pin-dekton-m21-pro",
    sku: "CB-DK-M21PRO",
    name: "Combo Khoan 13mm + M\xE1y m\xE0i g\xF3c Pin M21 Dekton (T\u1EB7ng 2 Pin 4.0Ah)",
    brand: "Dekton",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Khoan pin kh\xF4ng ch\u1ED5i than",
    powerSource: "pin",
    visualKind: "grinder",
    price: 339e4,
    originalPrice: 41e5,
    rating: 4.8,
    reviewCount: 154,
    viewCount: 3190,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Dekton",
    inStock: true,
    statusLabel: "Combo b\xE1n ch\u1EA1y",
    shortSummary: "H\u1EC7 ch\xE2n pin ph\u1ED5 th\xF4ng M21, \u0111\u1ED9ng c\u01A1 kh\xF4ng ch\u1ED5i than c\u1EF1c kh\u1ECFe cho th\u1EE3 c\u01A1 kh\xED.",
    description: "Combo 2 m\xE1y thi\u1EBFt y\u1EBFu g\u1ED3m khoan 3 ch\u1EE9c n\u0103ng 95Nm v\xE0 m\xE1y m\xE0i pin 100mm c\xF4ng t\u1EAFc tr\u01B0\u1EE3t an to\xE0n.",
    colorName: "Xanh D\u01B0\u01A1ng",
    colorHex: "#2563EB",
    versionLabel: "Combo M21 Pro (Xanh)",
    featuredGroup: "may-mai",
    isCombo: true,
    isDailyDeal: true,
    showcaseTag: "Dekton",
    highlights: { powerOrVoltage: "Pin 21V Brushless", performance: "95 Nm \xB7 \u0110\u0129a 100mm", weight: "3.6 kg" },
    specs: [
      { label: "Ch\xE2n pin", value: "Ph\u1ED5 th\xF4ng M21" },
      { label: "\u0110\u1ED9ng c\u01A1", value: "Brushless kh\xF4ng ch\u1ED5i than" }
    ],
    variants: [
      { id: "cb-dekton-01-blue", label: "B\u1EA3n Xanh D\u01B0\u01A1ng \xB7 2 Pin 4.0Ah + S\u1EA1c", price: 339e4, originalPrice: 41e5, inStock: true, sku: "CB-DK-BLUE", colorName: "Xanh D\u01B0\u01A1ng", colorHex: "#2563EB" },
      { id: "cb-dekton-01-olive", label: "B\u1EA3n X\xE1m R\xEAu Limited \xB7 2 Pin 5.0Ah Plus", price: 379e4, originalPrice: 449e4, inStock: true, sku: "CB-DK-OLIVE", colorName: "X\xE1m R\xEAu", colorHex: "#4D7C0F" }
    ],
    recommendedFor: "Th\u1EE3 s\u1EAFt, th\u1EE3 m\xE1i t\xF4n, s\u1EEDa ch\u1EEFa nh\xE0 x\u01B0\u1EDFng l\u01B0u \u0111\u1ED9ng"
  },
  {
    id: "cb-hukan-01",
    slug: "combo-siet-bulong-khoan-hukan-gen3",
    sku: "CB-HK-GEN3",
    name: "Combo Si\u1EBFt Bulong 550Nm + Khoan 13mm Hukan Gen 3 (2 Pin 4.0Ah)",
    brand: "Hukan",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Khoan pin kh\xF4ng ch\u1ED5i than",
    powerSource: "pin",
    visualKind: "impact-wrench",
    price: 295e4,
    originalPrice: 358e4,
    rating: 4.8,
    reviewCount: 141,
    viewCount: 2890,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Hukan",
    inStock: true,
    statusLabel: "Gi\xE1 t\u1ED1t nh\u1EA5t ph\xE2n kh\xFAc",
    shortSummary: "C\u1EB7p \u0111\xF4i m\u1EDF \u1ED1c xe m\xE1y & khoan t\u01B0\u1EDDng c\u1EF1c kh\u1ECFe, v\u1ECF b\u1ECDc cao su ch\u1ED1ng va \u0111\u1EADp.",
    description: "Combo Hukan Gen 3 th\u1EBF h\u1EC7 m\u1EDBi thi\u1EBFt k\u1EBF nh\u1ECF g\u1ECDn, ch\xE2n pin M21 d\u1EC5 thay th\u1EBF, k\xE8m vali nh\u1EF1a c\u1EE9ng c\xE1p.",
    colorName: "V\xE0ng Cam Hukan",
    colorHex: "#D97706",
    versionLabel: "Gen 3 \xB7 Vali 2 Pin 4.0Ah",
    featuredGroup: "may-siet-bulong",
    isCombo: true,
    showcaseTag: "Hukan",
    highlights: { powerOrVoltage: "Pin 21V Brushless", performance: "Bulong 550Nm + Khoan 90Nm", weight: "3.4 kg" },
    specs: [
      { label: "L\u1EF1c si\u1EBFt bulong", value: "550 Nm" },
      { label: "Pin \u0111i k\xE8m", value: "2 Pin 10 Cell 4.0Ah + S\u1EA1c nhanh" }
    ],
    variants: [
      { id: "cb-hukan-01-gold", label: "M\xE0u V\xE0ng Cam truy\u1EC1n th\u1ED1ng (Vali 2 Pin)", price: 295e4, originalPrice: 358e4, inStock: true, sku: "CB-HK-GOLD", colorName: "V\xE0ng Cam", colorHex: "#D97706" },
      { id: "cb-hukan-01-gray", label: "M\xE0u X\xE1m Titan Gen 3 (Vali 2 Pin 5.0Ah)", price: 325e4, originalPrice: 389e4, inStock: true, sku: "CB-HK-GRAY", colorName: "X\xE1m Titan", colorHex: "#52525B" }
    ],
    recommendedFor: "Ti\u1EC7m s\u1EEDa xe, th\u1EE3 gi\xE0n gi\xE1o v\xE0 c\u01A1 kh\xED d\xE2n d\u1EE5ng"
  },
  {
    id: "cb-yupai-01",
    slug: "combo-bulong-khoan-pin-yupai-y21",
    sku: "CB-YP-Y21",
    name: "Combo Si\u1EBFt Bulong & Chuy\xEAn V\xEDt Yupai Y21 Pro (2 Pin 4.5Ah)",
    brand: "Yupai",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Khoan pin kh\xF4ng ch\u1ED5i than",
    powerSource: "pin",
    visualKind: "impact-wrench",
    price: 259e4,
    originalPrice: 315e4,
    rating: 4.8,
    reviewCount: 78,
    viewCount: 2150,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Yupai",
    inStock: true,
    statusLabel: "Combo si\xEAu ti\u1EBFt ki\u1EC7m",
    shortSummary: '\u0110\u1EA7u 2-in-1 v\u1EEBa g\u1EAFn kh\u1EA9u 1/2" v\u1EEBa g\u1EAFn m\u0169i v\xEDt l\u1EE5c gi\xE1c ti\u1EC7n l\u1EE3i, ti\u1EBFt ki\u1EC7m th\u1EDDi gian.',
    description: "B\u1ED9 \u0111\xF4i Yupai Y21 Pro chuy\xEAn b\u1EAFn t\xF4n v\xE0 l\u1EAFp r\xE1p k\u1EBFt c\u1EA5u th\xE9p nh\u1EB9, \u0111\u1ED9 b\u1EC1n cao v\xE0 pin d\xF2ng x\u1EA3 l\u1EDBn.",
    colorName: "\u0110\u1ECF \u0110en",
    colorHex: "#DC2626",
    versionLabel: "Y21 Pro \xB7 2 Pin 4.5Ah",
    featuredGroup: "may-siet-bulong",
    isCombo: true,
    showcaseTag: "Yupai",
    highlights: { powerOrVoltage: "Pin 21V Brushless", performance: "480 Nm \xB7 \u0110\u1EA7u 2 trong 1", weight: "3.1 kg" },
    specs: [
      { label: "Th\u01B0\u01A1ng hi\u1EC7u", value: "Yupai" },
      { label: "Pin", value: "2 Pin 4.5Ah hi\u1EC3n th\u1ECB ph\u1EA7n tr\u0103m" }
    ],
    variants: [
      { id: "cb-yupai-01-std", label: "B\u1ED9 2 M\xE1y + 2 Pin 4.5Ah + S\u1EA1c b\xE0n", price: 259e4, originalPrice: 315e4, inStock: true, sku: "CB-YP-Y21", colorName: "\u0110\u1ECF \u0110en", colorHex: "#DC2626" }
    ],
    recommendedFor: "Th\u1EE3 l\u1EE3p m\xE1i t\xF4n, l\u1EAFp d\u1EF1ng khung th\xE9p ti\u1EC1n ch\u1EBF"
  },
  {
    id: "cb-dewalt-01",
    slug: "combo-dewalt-dck268p2-20v",
    sku: "CB-DW-268P2",
    name: "Combo Khoan B\xFAa DCD796 + B\u1EAFn V\xEDt DCF887 DeWalt 20V Max (2 Pin 5.0Ah)",
    brand: "DeWalt",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Khoan pin kh\xF4ng ch\u1ED5i than",
    powerSource: "pin",
    visualKind: "drill",
    price: 789e4,
    originalPrice: 895e4,
    rating: 5,
    reviewCount: 115,
    viewCount: 3420,
    warrantyMonths: 36,
    origin: "Ch\xEDnh h\xE3ng DeWalt \xB7 B\u1EA3o h\xE0nh 3 n\u0103m",
    inStock: true,
    statusLabel: "B\u1EA3o h\xE0nh 36 th\xE1ng",
    shortSummary: "C\u1EB7p m\xE1y huy\u1EC1n tho\u1EA1i chu\u1EA9n M\u1EF9 20V Max XR kh\xF4ng ch\u1ED5i than, k\xE8m 2 Pin 5.0Ah ch\xEDnh h\xE3ng.",
    description: "Combo cao c\u1EA5p DeWalt DCK268P2 \u0111\xE1p \u1EE9ng c\u01B0\u1EDDng \u0111\u1ED9 c\xF4ng tr\xECnh li\xEAn t\u1EE5c v\u1EDBi hi\u1EC7u su\u1EA5t cao v\xE0 tu\u1ED5i th\u1ECD v\u01B0\u1EE3t tr\u1ED9i.",
    colorName: "V\xE0ng \u0110en DeWalt",
    colorHex: "#EAB308",
    versionLabel: "20V Max XR \xB7 2 Pin 5.0Ah",
    featuredGroup: "may-khoan-pin",
    isCombo: true,
    showcaseTag: "DeWalt",
    highlights: { powerOrVoltage: "Pin 20V Max XR", performance: "70 Nm + 205 Nm", weight: "3.8 kg" },
    specs: [
      { label: "B\u1EA3o h\xE0nh", value: "36 th\xE1ng ch\xEDnh h\xE3ng DeWalt" },
      { label: "Pin k\xE8m theo", value: "2 Pin 20V 5.0Ah + S\u1EA1c DCB115" }
    ],
    variants: [
      { id: "cb-dewalt-01-bag", label: "Full b\u1ED9 2 m\xE1y + 2 Pin 5.0Ah + T\xFAi DeWalt", price: 789e4, originalPrice: 895e4, inStock: true, sku: "CB-DW-BAG", colorName: "V\xE0ng \u0110en", colorHex: "#EAB308" }
    ],
    recommendedFor: "Nh\xE0 th\u1EA7u c\u01A1 \u0111i\u1EC7n M&E, k\u1EF9 s\u01B0 c\xF4ng tr\xECnh v\xE0 x\u01B0\u1EDFng g\u1ED7 cao c\u1EA5p"
  },
  // ================= MÁY HÀN (QUE / MIG / TIG / PLASMA / LASER / BIẾN THẾ) =================
  {
    id: "wl-mig-01",
    slug: "may-han-mig-khong-dung-khi-dekton-mig-250",
    sku: "DK-MIG250-MINI",
    name: "M\xE1y h\xE0n MIG kh\xF4ng d\xF9ng kh\xED Dekton MIG-250 Pro (2 ch\u1EE9c n\u0103ng MIG & Que)",
    brand: "Dekton",
    categoryId: "may-han-phu-kien",
    subCategory: "M\xE1y h\xE0n MIG",
    powerSource: "dien",
    visualKind: "welder",
    price: 289e4,
    originalPrice: 345e4,
    rating: 4.9,
    reviewCount: 182,
    viewCount: 3910,
    warrantyMonths: 18,
    origin: "Ch\xEDnh h\xE3ng Dekton",
    inStock: true,
    statusLabel: "Deal h\u1EDDi \xB7 T\u1EB7ng cu\u1ED9n d\xE2y 1kg",
    shortSummary: "H\xE0n s\u1EAFt m\u1ECFng kh\xF4ng th\u1EE7ng, kh\xF4ng c\u1EA7n b\xECnh kh\xED c\u1ED3ng k\u1EC1nh, m\u1ED1i h\xE0n ng\u1EA5u \u0111\u1EB9p \xEDt x\u1EC9.",
    description: "M\xE1y h\xE0n MIG l\xF5i thu\u1ED1c 1kg s\u1EED d\u1EE5ng c\u1EF1c k\u1EF3 d\u1EC5 cho c\u1EA3 ng\u01B0\u1EDDi m\u1EDBi t\u1EADp h\xE0n l\u1EABn th\u1EE3 c\u01A1 kh\xED d\xE2n d\u1EE5ng.",
    colorName: "Xanh D\u01B0\u01A1ng",
    colorHex: "#2563EB",
    versionLabel: "MIG 250 Pro \xB7 2 Ch\u1EE9c n\u0103ng",
    featuredGroup: "may-han",
    isDailyDeal: true,
    showcaseTag: "M\xE1y h\xE0n Mig",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 250A", performance: "D\xE2y 0.8-1.0mm \xB7 Que 3.2mm", weight: "5.5 kg" },
    specs: [
      { label: "Ch\u1EBF \u0111\u1ED9 h\xE0n", value: "MIG kh\xF4ng kh\xED & H\xE0n que MMA" },
      { label: "Cu\u1ED9n d\xE2y h\u1ED7 tr\u1EE3", value: "Cu\u1ED9n 1kg (0.8mm / 1.0mm)" }
    ],
    variants: [
      { id: "wl-mig-01-std", label: "M\xE1y + S\xFAng MIG 3m + K\xECm h\xE0n + 1 Cu\u1ED9n d\xE2y", price: 289e4, originalPrice: 345e4, inStock: true, sku: "DK-MIG250-STD", colorName: "Xanh D\u01B0\u01A1ng", colorHex: "#2563EB" },
      { id: "wl-mig-01-red", label: "B\u1EA3n \u0110\u1ECF C\xF4ng Tr\xECnh + 2 Cu\u1ED9n d\xE2y + M\u1EB7t n\u1EA1", price: 319e4, originalPrice: 379e4, inStock: true, sku: "DK-MIG250-RED", colorName: "\u0110\u1ECF \u0110en", colorHex: "#DC2626" }
    ],
    recommendedFor: "H\xE0n s\u1EAFt h\u1ED9p m\u1ECFng, l\xE0m c\u1EEDa c\u1ED5ng, m\xE1i t\xF4n, b\xE0n gh\u1EBF inox"
  },
  {
    id: "wl-tig-01",
    slug: "may-han-tig-inox-jasic-tig-200s-w221",
    sku: "JS-TIG200S",
    name: "M\xE1y h\xE0n TIG Inox chuy\xEAn d\u1EE5ng Jasic TIG-200S W221 (H\xE0n TIG & Que)",
    brand: "Jasic",
    categoryId: "may-han-phu-kien",
    subCategory: "M\xE1y h\xE0n TIG",
    powerSource: "dien",
    visualKind: "welder",
    price: 459e4,
    originalPrice: 525e4,
    rating: 4.9,
    reviewCount: 94,
    viewCount: 2560,
    warrantyMonths: 18,
    origin: "Ch\xEDnh h\xE3ng Jasic",
    inStock: true,
    statusLabel: "H\xE0n Inox s\xE1ng b\xF3ng",
    shortSummary: "\u0110\xE1nh l\u1EEDa cao t\u1EA7n HF kh\xF4ng ch\u1EA1m kim, m\u1ED1i h\xE0n Inox \u0111\u1EC1u \u0111\u1EB9p \xEDt ph\u1EA3i m\xE0i.",
    description: "D\xF2ng m\xE1y h\xE0n TIG h\u1ED3 quang cao t\u1EA7n chu\u1EA9n c\xF4ng nghi\u1EC7p, \u0111\xE1p \u1EE9ng h\xE0n Inox m\u1ECFng 0.5mm \u0111\u1EBFn 5mm.",
    colorName: "Cam Jasic",
    colorHex: "#EA580C",
    versionLabel: "W221 \xB7 Cao t\u1EA7n HF",
    featuredGroup: "may-han",
    showcaseTag: "M\xE1y h\xE0n Tig",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 200A", performance: "TIG HF + H\xE0n que", weight: "6.8 kg" },
    specs: [
      { label: "Ch\u1EE9c n\u0103ng", value: "TIG Cao t\u1EA7n + H\xE0n que" },
      { label: "\u0110\u1ED9 d\xE0y v\u1EADt li\u1EC7u", value: "0.5 \u2013 5.0 mm (Inox, th\xE9p, \u0111\u1ED3ng)" }
    ],
    variants: [
      { id: "wl-tig-01-std", label: "M\xE1y + S\xFAng TIG 4m + \u0110\u1ED3ng h\u1ED3 Argon", price: 459e4, originalPrice: 525e4, inStock: true, sku: "JS-TIG200S" }
    ],
    recommendedFor: "Th\u1EE3 gia c\xF4ng lan can Inox, t\u1EE7 b\u1EBFp c\xF4ng nghi\u1EC7p, b\u1ED3n ch\u1EE9a"
  },
  {
    id: "wl-plasma-01",
    slug: "may-cat-plasma-jasic-cut-40-l207",
    sku: "JS-CUT40-L207",
    name: "M\xE1y c\u1EAFt Plasma Jasic CUT 40 L207 (C\u1EAFt s\u1EAFt th\xE9p d\xE0y \u0111\u1EBFn 12mm)",
    brand: "Jasic",
    categoryId: "may-han-phu-kien",
    subCategory: "M\xE1y c\u1EAFt Plasma",
    powerSource: "dien",
    visualKind: "welder",
    price: 539e4,
    originalPrice: 599e4,
    rating: 4.8,
    reviewCount: 63,
    viewCount: 2040,
    warrantyMonths: 18,
    origin: "Ch\xEDnh h\xE3ng Jasic",
    inStock: true,
    statusLabel: "C\u1EAFt \u0111\u1EB9p 8mm \xB7 C\u1EAFt ph\xE1 12mm",
    shortSummary: "\u0110\u01B0\u1EDDng c\u1EAFt s\u1EAFc n\xE9t \xEDt ba via, \u0111\u1ED3ng h\u1ED3 \xE1p su\u1EA5t kh\xED t\xEDch h\u1EE3p ngay m\u1EB7t tr\u01B0\u1EDBc.",
    description: "M\xE1y c\u1EAFt kim lo\u1EA1i Plasma d\xF9ng kh\xED n\xE9n th\xF4ng th\u01B0\u1EDDng, ti\u1EBFt ki\u1EC7m \u0111\xE1 c\u1EAFt v\xE0 t\u0103ng t\u1ED1c \u0111\u1ED9 gia c\xF4ng g\u1EA5p 3 l\u1EA7n.",
    colorName: "Cam Jasic",
    colorHex: "#EA580C",
    versionLabel: "CUT 40 \xB7 L207",
    featuredGroup: "may-han",
    showcaseTag: "M\xE1y c\u1EAFt plasma",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 40A", performance: "C\u1EAFt t\u1ED1i \u0111a 12mm", weight: "8.2 kg" },
    specs: [
      { label: "Kh\u1EA3 n\u0103ng c\u1EAFt \u0111\u1EB9p", value: "1 \u2013 8 mm (th\xE9p, inox, nh\xF4m, \u0111\u1ED3ng)" },
      { label: "\xC1p su\u1EA5t kh\xED y\xEAu c\u1EA7u", value: "4 \u2013 5 Bar" }
    ],
    variants: [
      { id: "wl-plasma-01-std", label: "M\xE1y + S\xFAng c\u1EAFt PT31 4m + B\u1ED9 l\u1ECDc kh\xED", price: 539e4, originalPrice: 599e4, inStock: true, sku: "JS-CUT40" }
    ],
    recommendedFor: "X\u01B0\u1EDFng c\u01A1 kh\xED c\u1EAFt b\u1EA3n m\xE3, hoa v\u0103n s\u1EAFt ngh\u1EC7 thu\u1EADt, gara \xF4 t\xF4"
  },
  {
    id: "wl-laser-weld-01",
    slug: "may-han-laser-cam-tay-mini-1500w-gpa",
    sku: "GPA-LW1500",
    name: "M\xE1y h\xE0n Laser Fiber c\u1EA7m tay l\xE0m m\xE1t kh\xED 1500W (Si\xEAu nhanh 4 trong 1)",
    brand: "Jasic",
    categoryId: "may-han-phu-kien",
    subCategory: "M\xE1y h\xE0n Laser",
    powerSource: "dien",
    visualKind: "welder",
    price: 295e5,
    originalPrice: 33e6,
    rating: 5,
    reviewCount: 29,
    viewCount: 2740,
    warrantyMonths: 24,
    origin: "C\xF4ng ngh\u1EC7 Laser Fiber \xB7 B\u1EA3o h\xE0nh 24T",
    inStock: true,
    statusLabel: "H\xE0n nhanh g\u1EA5p 5 l\u1EA7n TIG",
    shortSummary: "H\xE0n nh\xF4m, inox, s\u1EAFt c\u1EF1c \u0111\u1EB9p kh\xF4ng ch\xE1y bi\u1EBFn d\u1EA1ng, t\xEDch h\u1EE3p t\u1EA9y r\u1EC9 & c\u1EAFt laser.",
    description: "Gi\u1EA3i ph\xE1p h\xE0n Laser Fiber th\u1EBF h\u1EC7 m\u1EDBi k\xEDch th\u01B0\u1EDBc nh\u1ECF g\u1ECDn di \u0111\u1ED9ng, d\u1EC5 thao t\xE1c ngay sau 15 ph\xFAt l\xE0m quen.",
    colorName: "\u0110en \u0110\u1ECF C\xF4ng Nghi\u1EC7p",
    colorHex: "#DC2626",
    versionLabel: "1500W \xB7 L\xE0m m\xE1t kh\xED",
    featuredGroup: "may-han",
    showcaseTag: "M\xE1y h\xE0n laser",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 1500W", performance: "H\xE0n ng\u1EA5u 0.5\u20134mm", weight: "36 kg (b\xE1nh xe)" },
    specs: [
      { label: "C\xF4ng su\u1EA5t ngu\u1ED3n Laser", value: "1500W Fiber" },
      { label: "Ch\u1EBF \u0111\u1ED9", value: "H\xE0n \xB7 C\u1EAFt \xB7 T\u1EA9y r\u1EC9 b\u1EC1 m\u1EB7t" }
    ],
    variants: [
      { id: "wl-laser-weld-01-std", label: "Tr\u1ECDn b\u1ED9 m\xE1y + S\xFAng h\xE0n + B\u1ED9 c\u1EA5p d\xE2y t\u1EF1 \u0111\u1ED9ng", price: 295e5, originalPrice: 33e6, inStock: true, sku: "GPA-LW1500" }
    ],
    recommendedFor: "X\u01B0\u1EDFng c\u01A1 kh\xED ch\xEDnh x\xE1c, gia c\xF4ng t\u1EE7 \u0111i\u1EC7n, n\u1ED9i th\u1EA5t Inox cao c\u1EA5p"
  },
  {
    id: "wl-transformer-01",
    slug: "bien-the-han-day-dong-250a-tien-dat",
    sku: "BT-TD-250A",
    name: "Bi\u1EBFn th\u1EBF h\xE0n d\xE2y \u0111\u1ED3ng 100% 250A Ti\u1EBFn \u0110\u1EA1t (Ch\u1ECBu t\u1EA3i c\xF4ng tr\xECnh n\u1EB7ng)",
    brand: "Total",
    categoryId: "may-han-phu-kien",
    subCategory: "Bi\u1EBFn th\u1EBF h\xE0n",
    powerSource: "dien",
    visualKind: "welder",
    price: 365e4,
    originalPrice: 415e4,
    rating: 4.8,
    reviewCount: 54,
    viewCount: 1620,
    warrantyMonths: 24,
    origin: "D\xE2y \u0111\u1ED3ng 100% \xB7 Ch\u1ED1ng qu\xE1 nhi\u1EC7t",
    inStock: true,
    statusLabel: "Qu\u1EA5n d\xE2y \u0111\u1ED3ng 100%",
    shortSummary: "H\xE0n k\xE9o que 3.2mm \u2013 4.0mm c\u1EA3 ng\xE0y kh\xF4ng ng\u1EAFt nhi\u1EC7t, c\u1EF1c b\u1EC1n trong m\xF4i tr\u01B0\u1EDDng \u1EA9m b\u1EE5i.",
    description: "M\xE1y bi\u1EBFn th\u1EBF h\xE0n c\u01A1 truy\u1EC1n th\u1ED1ng trang b\u1ECB qu\u1EA1t t\u1EA3n nhi\u1EC7t l\u1EDBn v\xE0 b\xE1nh xe \u0111\u1EA9y ch\u1EAFc ch\u1EAFn.",
    colorName: "Xanh \u0110en",
    colorHex: "#0F766E",
    versionLabel: "250A \xB7 D\xE2y \u0110\u1ED3ng",
    featuredGroup: "may-han",
    showcaseTag: "Bi\u1EBFn th\u1EBF h\xE0n",
    highlights: { powerOrVoltage: "220V / 380V \xB7 250A", performance: "Que 2.5 \u2013 4.0mm", weight: "26 kg" },
    specs: [
      { label: "V\u1EADt li\u1EC7u cu\u1ED9n d\xE2y", value: "\u0110\u1ED3ng nguy\xEAn ch\u1EA5t 100%" },
      { label: "C\u1EE1 que", value: "2.5mm \u2013 4.0mm li\xEAn t\u1EE5c" }
    ],
    variants: [
      { id: "wl-transformer-01-std", label: "M\xE1y bi\u1EBFn th\u1EBF 250A c\xF3 b\xE1nh xe", price: 365e4, originalPrice: 415e4, inStock: true, sku: "BT-TD-250A" }
    ],
    recommendedFor: "X\u01B0\u1EDFng k\u1EBFt c\u1EA5u th\xE9p l\u1EDBn, c\xF4ng tr\xECnh x\xE2y d\u1EF1ng k\xE9o que 4.0mm"
  },
  // ================= PHỤ KIỆN MÁY HÀN =================
  {
    id: "wa-mask-01",
    slug: "mat-na-han-dien-tu-tu-toi-jasic-true-color",
    sku: "PKH-MASK-TC",
    name: "M\u1EB7t n\u1EA1 h\xE0n \u0111i\u1EC7n t\u1EED t\u1EF1 t\u1ED1i True Color Jasic (C\u1EA3m bi\u1EBFn 4 m\u1EAFt si\xEAu nh\u1EA1y)",
    brand: "Jasic",
    categoryId: "may-han-phu-kien",
    subCategory: "Ph\u1EE5 ki\u1EC7n h\xE0n",
    powerSource: "thucong",
    visualKind: "welding-accessory",
    price: 49e4,
    originalPrice: 62e4,
    rating: 4.9,
    reviewCount: 205,
    viewCount: 3480,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Jasic",
    inStock: true,
    statusLabel: "B\u1EA3o v\u1EC7 m\u1EAFt tuy\u1EC7t \u0111\u1ED1i",
    shortSummary: "T\u1EF1 \u0111\u1ED9ng t\u1ED1i trong 1/25.000 gi\xE2y khi b\u1EAFt h\u1ED3 quang, nh\xECn r\xF5 m\xE0u th\u1EADt tr\u01B0\u1EDBc khi h\xE0n.",
    description: "Trang b\u1ECB pin n\u0103ng l\u01B0\u1EE3ng m\u1EB7t tr\u1EDDi k\u1EBFt h\u1EE3p pin c\xFAc \xE1o CR2032 thay th\u1EBF d\u1EC5 d\xE0ng, ph\xF9 h\u1EE3p h\xE0n Que, MIG v\xE0 TIG.",
    colorName: "\u0110en \u0110\u1ECF",
    colorHex: "#DC2626",
    versionLabel: "True Color \xB7 4 C\u1EA3m bi\u1EBFn",
    featuredGroup: "phu-kien-may-han",
    showcaseTag: "Ph\u1EE5 ki\u1EC7n Que",
    highlights: { powerOrVoltage: "Pin n\u0103ng l\u01B0\u1EE3ng m\u1EB7t tr\u1EDDi", performance: "T\u1ED1i 1/25.000 gi\xE2y", weight: "0.48 kg" },
    specs: [
      { label: "S\u1ED1 c\u1EA3m bi\u1EBFn h\u1ED3 quang", value: "4 c\u1EA3m bi\u1EBFn si\xEAu nh\u1EA1y" },
      { label: "Ch\u1ED1ng tia c\u1EF1c t\xEDm/h\u1ED3ng ngo\u1EA1i", value: "DIN 16 m\u1ECDi l\xFAc" }
    ],
    variants: [
      { id: "wa-mask-01-red", label: "M\xE0u \u0110\u1ECF \u0110en Carbon", price: 49e4, originalPrice: 62e4, inStock: true, sku: "PKH-MASK-RED", colorName: "\u0110\u1ECF \u0110en", colorHex: "#DC2626" },
      { id: "wa-mask-01-black", label: "M\xE0u \u0110en Nh\xE1m Ti\xEAu chu\u1EA9n", price: 45e4, originalPrice: 58e4, inStock: true, sku: "PKH-MASK-BLK", colorName: "\u0110en Nh\xE1m", colorHex: "#18181B" }
    ],
    recommendedFor: "T\u1EA5t c\u1EA3 th\u1EE3 h\xE0n Que, MIG, TIG tr\xE1nh \u0111au m\u1EAFt do tia l\u1EEDa h\xE0n"
  },
  {
    id: "wa-mig-01",
    slug: "bo-sung-han-mig-15ak-kem-10-bep-han",
    sku: "PKH-MIG-15AK",
    name: "B\u1ED9 s\xFAng h\xE0n MIG 15AK d\xE2y d\xE0i 3 m\xE9t + 10 B\xE9p h\xE0n \u0111\u1ED3ng 0.8/1.0mm",
    brand: "Dekton",
    categoryId: "may-han-phu-kien",
    subCategory: "Ph\u1EE5 ki\u1EC7n h\xE0n",
    powerSource: "thucong",
    visualKind: "welding-accessory",
    price: 54e4,
    originalPrice: 65e4,
    rating: 4.8,
    reviewCount: 118,
    viewCount: 2590,
    warrantyMonths: 6,
    origin: "Ch\xEDnh h\xE3ng Dekton",
    inStock: true,
    statusLabel: "Chu\u1EA9n gi\u1EAFc Euro th\xF4ng d\u1EE5ng",
    shortSummary: "C\xE1p \u0111\u1ED3ng m\u1EC1m ch\u1ECBu t\u1EA3i 180A, t\u1EB7ng k\xE8m 10 b\xE9p \u0111\u1ED3ng \u0111\u1ECF v\xE0 2 ch\u1EE5p kh\xED ch\u1ED1ng d\xEDnh.",
    description: "Ph\u1EE5 ki\u1EC7n thay th\u1EBF chu\u1EA9n Euro cho h\u1EA7u h\u1EBFt m\xE1y h\xE0n MIG 200A\u2013250A d\xF9ng kh\xED v\xE0 kh\xF4ng kh\xED.",
    colorName: "\u0110en Xanh",
    colorHex: "#2563EB",
    versionLabel: "15AK \xB7 D\xE0i 3m",
    featuredGroup: "phu-kien-may-han",
    showcaseTag: "Ph\u1EE5 ki\u1EC7n Mig",
    highlights: { powerOrVoltage: "T\u1EA3i 180A \u2013 220A", performance: "D\xE0i 3m + 10 B\xE9p", weight: "1.4 kg" },
    specs: [
      { label: "Chu\u1EA9n k\u1EBFt n\u1ED1i", value: "Gi\u1EAFc Euro th\xF4ng d\u1EE5ng" },
      { label: "Chi\u1EC1u d\xE0i d\xE2y", value: "3 m\xE9t" }
    ],
    variants: [
      { id: "wa-mig-01-3m", label: "D\xE2y 3 m\xE9t + 10 B\xE9p \u0111\u1ED3ng 0.8mm", price: 54e4, originalPrice: 65e4, inStock: true, sku: "PKH-MIG-3M" },
      { id: "wa-mig-01-5m", label: "D\xE2y 5 m\xE9t + 10 B\xE9p \u0111\u1ED3ng 1.0mm", price: 69e4, originalPrice: 82e4, inStock: true, sku: "PKH-MIG-5M" }
    ],
    recommendedFor: "Thay th\u1EBF s\xFAng h\xE0n MIG b\u1ECB m\xF2n ru\u1ED9t g\xE0 ho\u1EB7c \u0111\u1EE9t c\xE1p ng\u1EA7m"
  },
  {
    id: "wa-tig-01",
    slug: "bo-sung-han-tig-qq150-va-su-chup-kim",
    sku: "PKH-TIG-QQ150",
    name: "B\u1ED9 s\xFAng h\xE0n TIG QQ150 d\xE0i 4m + H\u1ED9p 10 Kim Vonfram \u0110\u1ECF & S\u1EE9 ch\u1EE5p kh\xED",
    brand: "Jasic",
    categoryId: "may-han-phu-kien",
    subCategory: "Ph\u1EE5 ki\u1EC7n h\xE0n",
    powerSource: "thucong",
    visualKind: "welding-accessory",
    price: 46e4,
    originalPrice: 55e4,
    rating: 4.8,
    reviewCount: 74,
    viewCount: 1840,
    warrantyMonths: 6,
    origin: "Ch\xEDnh h\xE3ng Jasic",
    inStock: true,
    statusLabel: "\u0110\u1EE7 s\u1EE9 s\u1ED1 4\u20135\u20136\u20137",
    shortSummary: "V\u1EA3i b\xF2 b\u1ECDc d\xE2y ch\u1ED1ng ch\xE1y, k\xE8m tr\u1ECDn b\u1ED9 k\u1EB9p kim, th\xE2n k\u1EB9p kim v\xE0 10 kim Vonfram.",
    description: "Ph\u1EE5 ki\u1EC7n chuy\xEAn d\u1EE5ng cho m\xE1y h\xE0n TIG 200A\u2013250A, ch\u1ECBu nhi\u1EC7t t\u1ED1t v\xE0 d\u1EABn kh\xED Argon k\xEDn tuy\u1EC7t \u0111\u1ED1i.",
    colorName: "\u0110en Cam",
    colorHex: "#EA580C",
    versionLabel: "QQ150 \xB7 D\xE0i 4m",
    featuredGroup: "phu-kien-may-han",
    showcaseTag: "Ph\u1EE5 ki\u1EC7n Tig",
    highlights: { powerOrVoltage: "Chu\u1EA9n gi\u1EAFc 2 ch\xE2n", performance: "D\xE0i 4m \xB7 T\u1EB7ng 10 Kim", weight: "1.6 kg" },
    specs: [
      { label: "Kim h\xE0n k\xE8m theo", value: "10 kim Vonfram \u0111\u1EA7u \u0111\u1ECF 1.6mm/2.4mm" }
    ],
    variants: [
      { id: "wa-tig-01-std", label: "Tr\u1ECDn b\u1ED9 QQ150 4m + 10 Kim + S\u1EE9", price: 46e4, originalPrice: 55e4, inStock: true, sku: "PKH-TIG-QQ150" }
    ],
    recommendedFor: "Th\u1EE3 h\xE0n TIG inox, h\xE0n \u1ED1ng m\u1ECFng y\xEAu c\u1EA7u b\u1EA3o d\u01B0\u1EE1ng \u0111\u1ECBnh k\u1EF3"
  },
  {
    id: "wa-plasma-01",
    slug: "bo-20-bep-cat-va-dien-cuc-plasma-pt31",
    sku: "PKH-PLASMA-PT31",
    name: "Combo 20 B\xE9p c\u1EAFt + 20 \u0110i\u1EC7n c\u1EF1c + 5 S\u1EE9 chia kh\xED Plasma PT31 / AG60",
    brand: "Total",
    categoryId: "may-han-phu-kien",
    subCategory: "Ph\u1EE5 ki\u1EC7n h\xE0n",
    powerSource: "thucong",
    visualKind: "welding-accessory",
    price: 32e4,
    originalPrice: 39e4,
    rating: 4.9,
    reviewCount: 91,
    viewCount: 1930,
    warrantyMonths: 6,
    origin: "\u0110\u1ED3ng h\u1EE3p kim ch\u1ECBu nhi\u1EC7t",
    inStock: true,
    statusLabel: "Ti\u1EBFt ki\u1EC7m 18%",
    shortSummary: "Gia c\xF4ng ch\xEDnh x\xE1c gi\xFAp tia c\u1EAFt t\u1EADp trung, \xEDt x\u1EC9 b\xE1m v\xE0 k\xE9o d\xE0i tu\u1ED5i th\u1ECD m\u1ECF c\u1EAFt.",
    description: "B\u1ED9 v\u1EADt t\u01B0 ti\xEAu hao chu\u1EA9n cho c\xE1c m\xE1y c\u1EAFt Plasma CUT 40 v\xE0 CUT 60 th\xF4ng d\u1EE5ng tr\xEAn th\u1ECB tr\u01B0\u1EDDng.",
    colorName: "\u0110\u1ED3ng \u0110\u1ECF",
    colorHex: "#B45309",
    versionLabel: "45 M\xF3n PT31 / AG60",
    featuredGroup: "phu-kien-may-han",
    showcaseTag: "C\u1EAFt Plasma",
    highlights: { powerOrVoltage: "T\u01B0\u01A1ng th\xEDch CUT40/60", performance: "45 chi ti\u1EBFt ti\xEAu hao", weight: "0.6 kg" },
    specs: [
      { label: "Chu\u1EA9n \u0111\u1EA7u c\u1EAFt", value: "PT31 (CUT40) ho\u1EB7c AG60 (CUT60)" }
    ],
    variants: [
      { id: "wa-plasma-pt31", label: "Chu\u1EA9n PT31 (Cho m\xE1y CUT 40)", price: 32e4, originalPrice: 39e4, inStock: true, sku: "PKH-PT31-45" },
      { id: "wa-plasma-ag60", label: "Chu\u1EA9n AG60 (Cho m\xE1y CUT 60)", price: 39e4, originalPrice: 46e4, inStock: true, sku: "PKH-AG60-45" }
    ],
    recommendedFor: "X\u01B0\u1EDFng c\u1EAFt CNC Plasma v\xE0 c\u1EAFt tay kim lo\u1EA1i t\u1EA5m"
  },
  {
    id: "wa-laser-01",
    slug: "kinh-bao-ho-han-laser-1064nm-va-bo-bep-laser",
    sku: "PKH-LASER-SET",
    name: "K\xEDnh b\u1EA3o h\u1ED9 tia Laser 1064nm OD6+ & B\u1ED9 5 Th\u1EA5u k\xEDnh b\u1EA3o v\u1EC7 + B\xE9p h\xE0n Laser",
    brand: "Jasic",
    categoryId: "may-han-phu-kien",
    subCategory: "Ph\u1EE5 ki\u1EC7n h\xE0n",
    powerSource: "thucong",
    visualKind: "welding-accessory",
    price: 68e4,
    originalPrice: 82e4,
    rating: 4.9,
    reviewCount: 44,
    viewCount: 1520,
    warrantyMonths: 6,
    origin: "Chu\u1EA9n an to\xE0n Laser OD6+",
    inStock: true,
    statusLabel: "Chu\u1EA9n th\u1EE3 Laser Fiber",
    shortSummary: "L\u1ECDc tri\u1EC7t \u0111\u1EC3 b\u01B0\u1EDBc s\xF3ng 1064nm b\u1EA3o v\u1EC7 gi\xE1c m\u1EA1c, k\xE8m b\xE9p \u0111\u1ED3ng & k\xEDnh b\u1EA3o v\u1EC7 D18.",
    description: "Ph\u1EE5 ki\u1EC7n b\u1EAFt bu\u1ED9c ph\u1EA3i c\xF3 khi v\u1EADn h\xE0nh m\xE1y h\xE0n c\u1EAFt Laser c\u1EA7m tay 1000W\u20132000W.",
    colorName: "Xanh L\u1EE5c B\u1EA3o",
    colorHex: "#059669",
    versionLabel: "PK Laser \xB7 OD6+",
    featuredGroup: "phu-kien-may-han",
    showcaseTag: "PK Laser",
    highlights: { powerOrVoltage: "B\u01B0\u1EDBc s\xF3ng 1064nm", performance: "K\xEDnh OD6+ \xB7 5 Th\u1EA5u k\xEDnh", weight: "0.35 kg" },
    specs: [
      { label: "M\u1EE9c l\u1ECDc tia", value: "OD6+ (1064nm)" }
    ],
    variants: [
      { id: "wa-laser-01-std", label: "K\xEDnh OD6+ + 5 Th\u1EA5u k\xEDnh + 5 B\xE9p \u0111\u1ED3ng", price: 68e4, originalPrice: 82e4, inStock: true, sku: "PKH-LASER-SET" }
    ],
    recommendedFor: "K\u1EF9 thu\u1EADt vi\xEAn v\u1EADn h\xE0nh m\xE1y h\xE0n Laser Fiber c\u1EA7m tay"
  },
  // ================= MÁY KHOAN PIN (ĐA HÃNG, ĐA MÀU, ĐA PHIÊN BẢN) =================
  {
    id: "dr-makita-01",
    slug: "may-khoan-pin-18v-makita-dhp486z",
    sku: "MK-DHP486Z",
    name: "M\xE1y khoan b\xFAa d\xF9ng pin 18V Makita DHP486Z (L\u1EF1c si\u1EBFt 130 Nm \xB7 2 m\xE0u)",
    brand: "Makita",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Khoan pin kh\xF4ng ch\u1ED5i than",
    powerSource: "pin",
    visualKind: "drill",
    price: 389e4,
    originalPrice: 439e4,
    rating: 4.9,
    reviewCount: 176,
    viewCount: 4120,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Makita",
    inStock: true,
    statusLabel: "Si\xEAu kh\u1ECFe 130 Nm",
    shortSummary: "Khoan r\xFAt l\xF5i nh\u1EB9, khoan t\u01B0\u1EDDng b\xEA t\xF4ng v\xE0 si\u1EBFt g\u1ED7 d\xE0y, c\xF3 b\u1EA3n m\xE0u Xanh & \u0110en.",
    description: "Makita DHP486Z s\u1EED d\u1EE5ng h\u1ED9p s\u1ED1 2 c\u1EA5p ho\xE0n to\xE0n b\u1EB1ng kim lo\u1EA1i, m\xF4-men xo\u1EAFn 130 Nm m\u1EA1nh m\u1EBD h\xE0ng \u0111\u1EA7u ph\xE2n kh\xFAc 18V.",
    colorName: "Xanh Ng\u1ECDc Makita",
    colorHex: "#0D9488",
    versionLabel: "DHP486 \xB7 Th\u1EBF h\u1EC7 M\u1EDBi",
    featuredGroup: "may-khoan-pin",
    showcaseTag: "Makita",
    highlights: { powerOrVoltage: "Pin 18V LXT Brushless", performance: "130 Nm \xB7 2.100 v/p", weight: "1.8 kg" },
    specs: [
      { label: "L\u1EF1c si\u1EBFt t\u1ED1i \u0111a", value: "130 Nm" },
      { label: "\u0110\u1EA7u k\u1EB9p", value: "Kim lo\u1EA1i 13mm" }
    ],
    variants: [
      { id: "dr-makita-01-teal", label: "Phi\xEAn b\u1EA3n Xanh Ng\u1ECDc (Th\xE2n m\xE1y)", price: 389e4, originalPrice: 439e4, inStock: true, sku: "MK-DHP486Z", colorName: "Xanh Ng\u1ECDc", colorHex: "#0D9488" },
      { id: "dr-makita-01-black", label: "Phi\xEAn b\u1EA3n \u0110en Carbon (Th\xE2n m\xE1y)", price: 399e4, originalPrice: 449e4, inStock: true, sku: "MK-DHP486ZB", colorName: "\u0110en Carbon", colorHex: "#18181B" },
      { id: "dr-makita-01-kit", label: "Full b\u1ED9 Xanh Ng\u1ECDc + 2 Pin 5.0Ah + S\u1EA1c nhanh", price: 649e4, originalPrice: 719e4, inStock: true, sku: "MK-DHP486RTJ", colorName: "Xanh Ng\u1ECDc", colorHex: "#0D9488" }
    ],
    recommendedFor: "Th\u1EE3 \u0111i\u1EC7n n\u01B0\u1EDBc khoan t\u01B0\u1EDDng b\xEA t\xF4ng, th\u1EE3 m\u1ED9c & c\u01A1 kh\xED n\u1EB7ng"
  },
  {
    id: "dr-dekton-01",
    slug: "may-khoan-pin-m21-dekton-id13120pro",
    sku: "DK-M21-ID13120",
    name: "M\xE1y khoan pin Dekton M21-ID13120PRO (120 Nm \xB7 Anti-Kickback \xB7 3 M\xE0u)",
    brand: "Dekton",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Khoan pin kh\xF4ng ch\u1ED5i than",
    powerSource: "pin",
    visualKind: "drill",
    price: 155e4,
    originalPrice: 185e4,
    rating: 4.9,
    reviewCount: 204,
    viewCount: 3650,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Dekton",
    inStock: true,
    statusLabel: "Ch\u1ED1ng v\u1EB7n c\u1ED5 tay",
    shortSummary: "C\xF3 n\xFAt b\u1EADt/t\u1EAFt ch\u1ED1ng l\u1EADt c\u1ED5 tay, ch\u1ECDn ngay 3 m\xE0u: Xanh D\u01B0\u01A1ng, X\xE1m R\xEAu ho\u1EB7c \u0110\u1ECF.",
    description: "M\u1EABu khoan pin qu\u1ED1c d\xE2n c\u1EE7a Dekton t\xEDch h\u1EE3p \u0111\xE8n LED chi\u1EBFu s\xE1ng ch\u1EE7 \u0111\u1ED9ng v\xE0 c\u1EA3m bi\u1EBFn b\u1EA3o v\u1EC7 c\u1ED5 tay khi k\u1EB9t m\u0169i.",
    colorName: "Xanh D\u01B0\u01A1ng",
    colorHex: "#2563EB",
    versionLabel: "Pro 120Nm \xB7 3 M\xE0u",
    featuredGroup: "may-khoan-pin",
    isDailyDeal: true,
    showcaseTag: "Dekton",
    highlights: { powerOrVoltage: "Pin 21V M21", performance: "120 Nm \xB7 Anti-Kickback", weight: "1.5 kg" },
    specs: [
      { label: "L\u1EF1c si\u1EBFt", value: "120 Nm" },
      { label: "Ch\u1EBF \u0111\u1ED9 an to\xE0n", value: "Anti-Kickback t\u1EF1 ng\u1EAFt" }
    ],
    variants: [
      { id: "dr-dekton-01-blue", label: "Th\xE2n m\xE1y m\xE0u Xanh D\u01B0\u01A1ng", price: 155e4, originalPrice: 185e4, inStock: true, sku: "DK-13120-BL", colorName: "Xanh D\u01B0\u01A1ng", colorHex: "#2563EB" },
      { id: "dr-dekton-01-olive", label: "Th\xE2n m\xE1y m\xE0u X\xE1m R\xEAu", price: 159e4, originalPrice: 189e4, inStock: true, sku: "DK-13120-OL", colorName: "X\xE1m R\xEAu", colorHex: "#4D7C0F" },
      { id: "dr-dekton-01-red", label: "Th\xE2n m\xE1y m\xE0u \u0110\u1ECF \u0110en + 2 Pin 4.0Ah", price: 259e4, originalPrice: 299e4, inStock: true, sku: "DK-13120-RD-KIT", colorName: "\u0110\u1ECF \u0110en", colorHex: "#DC2626" }
    ],
    recommendedFor: "Th\u1EE3 c\xF4ng tr\xECnh, th\u1EE3 l\u1EAFp \u0111i\u1EC1u h\xF2a, gia \u0111\xECnh c\u1EA7n m\xE1y kh\u1ECFe an to\xE0n"
  },
  {
    id: "dr-hukan-01",
    slug: "may-khoan-pin-hukan-g2-f88-10mm",
    sku: "HK-G2-F88",
    name: "M\xE1y khoan pin 10mm Hukan G2-F88 (Si\xEAu g\u1ECDn nh\u1EB9 \xB7 2 M\xE0u V\xE0ng/X\xE1m)",
    brand: "Hukan",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Khoan pin kh\xF4ng ch\u1ED5i than",
    powerSource: "pin",
    visualKind: "drill",
    price: 112e4,
    originalPrice: 135e4,
    rating: 4.8,
    reviewCount: 156,
    viewCount: 2780,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Hukan",
    inStock: true,
    statusLabel: "G\u1ECDn nh\u1EB9 0.95kg",
    shortSummary: "Thi\u1EBFt k\u1EBF th\xE2n ng\u1EAFn 155mm d\u1EC5 chui v\xE0o h\u1ED9c t\u1EE7, t\u1EB7ng k\xE8m 2 pin 16.8V s\u1EA1c nhanh.",
    description: "Phi\xEAn b\u1EA3n n\xE2ng c\u1EA5p G2-F88 c\xF3 3 ch\u1EE9c n\u0103ng: v\u1EB7n v\xEDt c\xF3 c\u1EA5p tr\u01B0\u1EE3t, khoan g\u1ED7 th\xE9p v\xE0 khoan b\xFAa nh\u1EB9 t\u01B0\u1EDDng g\u1EA1ch.",
    colorName: "V\xE0ng Cam Hukan",
    colorHex: "#D97706",
    versionLabel: "G2-F88 \xB7 16.8V",
    featuredGroup: "may-khoan-pin",
    showcaseTag: "Hukan",
    highlights: { powerOrVoltage: "Pin 16.8V Brushless", performance: "55 Nm \xB7 \u0110\u1EA7u 10mm", weight: "0.95 kg" },
    specs: [
      { label: "L\u1EF1c si\u1EBFt", value: "55 Nm (20 c\u1EA5p tr\u01B0\u1EE3t)" },
      { label: "Tr\u1ECDng l\u01B0\u1EE3ng", value: "0.95 kg" }
    ],
    variants: [
      { id: "dr-hukan-01-yellow", label: "M\xE0u V\xE0ng Cam \xB7 H\u1ED9p 2 Pin + S\u1EA1c", price: 112e4, originalPrice: 135e4, inStock: true, sku: "HK-F88-YL", colorName: "V\xE0ng Cam", colorHex: "#D97706" },
      { id: "dr-hukan-01-titanium", label: "M\xE0u X\xE1m Titan \xB7 H\u1ED9p 2 Pin + B\u1ED9 m\u0169i khoan", price: 124e4, originalPrice: 148e4, inStock: true, sku: "HK-F88-TT", colorName: "X\xE1m Titan", colorHex: "#52525B" }
    ],
    recommendedFor: "Th\u1EE3 th\u1EA1ch cao, l\u1EAFp \u0111\u1EB7t camera, s\u1EEDa ch\u1EEFa \u0111i\u1EC7n gia d\u1EE5ng tr\xEAn cao"
  },
  {
    id: "dr-total-01",
    slug: "may-khoan-pin-20v-total-tdli20051",
    sku: "TT-TDLI20051",
    name: "M\xE1y khoan v\u1EB7n v\xEDt d\xF9ng pin 20V Total TDLI20051 (K\xE8m 47 ph\u1EE5 ki\u1EC7n)",
    brand: "Total",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Khoan pin kh\xF4ng ch\u1ED5i than",
    powerSource: "pin",
    visualKind: "drill",
    price: 169e4,
    originalPrice: 195e4,
    rating: 4.8,
    reviewCount: 131,
    viewCount: 2450,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "K\xE8m 47 ph\u1EE5 ki\u1EC7n",
    shortSummary: "Mua v\u1EC1 d\xF9ng ngay kh\xF4ng c\u1EA7n s\u1EAFm th\xEAm m\u0169i khoan, h\u1ED9p nh\u1EF1a xanh ng\u1ECDc ch\u1EAFc ch\u1EAFn.",
    description: "B\u1ED9 khoan pin 20V Total P20S k\xE8m s\u1EB5n 2 pin 2.0Ah, s\u1EA1c v\xE0 47 \u0111\u1EA7u v\xEDt m\u0169i khoan th\xF4ng d\u1EE5ng.",
    colorName: "Xanh Ng\u1ECDc Total",
    colorHex: "#0F766E",
    versionLabel: "P20S \xB7 B\u1ED9 47 M\xF3n",
    featuredGroup: "may-khoan-pin",
    showcaseTag: "Total",
    highlights: { powerOrVoltage: "Pin 20V Share P20S", performance: "45 Nm \xB7 2 T\u1ED1c \u0111\u1ED9", weight: "1.2 kg" },
    specs: [
      { label: "H\u1EC7 sinh th\xE1i", value: "Total P20S 20V" }
    ],
    variants: [
      { id: "dr-total-01-kit", label: "Vali 2 Pin 2.0Ah + S\u1EA1c + 47 Ph\u1EE5 ki\u1EC7n", price: 169e4, originalPrice: 195e4, inStock: true, sku: "TT-TDLI20051" }
    ],
    recommendedFor: "Gia \u0111\xECnh t\u1EF1 s\u1EEDa ch\u1EEFa, th\u1EE3 l\u1EAFp \u0111\u1EB7t \u0111\u1ED3 g\u1ED7 n\u1ED9i th\u1EA5t"
  },
  // ================= MÁY SIẾT BULONG =================
  {
    id: "iw-makita-01",
    slug: "may-siet-bulong-pin-makita-dtw300z",
    sku: "MK-DTW300Z",
    name: "M\xE1y si\u1EBFt bu l\xF4ng d\xF9ng pin 18V Makita DTW300Z (330 Nm \xB7 4 c\u1EA5p l\u1EF1c)",
    brand: "Makita",
    categoryId: "dung-cu-dung-pin",
    subCategory: "M\xE1y si\u1EBFt bu l\xF4ng",
    powerSource: "pin",
    visualKind: "impact-wrench",
    price: 395e4,
    originalPrice: 445e4,
    rating: 4.9,
    reviewCount: 112,
    viewCount: 3090,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Makita",
    inStock: true,
    statusLabel: "T\u1EF1 d\u1EEBng khi th\xE1o \u1ED1c",
    shortSummary: "Si\xEAu g\u1ECDn d\xE0i ch\u1EC9 144mm, ch\u1EBF \u0111\u1ED9 Auto-Stop ch\u1ED1ng r\u01A1i \u1ED1c khi v\u1EB7n ng\u01B0\u1EE3c chi\u1EC1u.",
    description: "Makita DTW300Z l\xE0 d\xF2ng s\xFAng m\u1EDF bulong t\u1EA7m trung b\xE1n ch\u1EA1y nh\u1EA5t cho th\u1EE3 s\u1EEDa xe v\xE0 th\u1EE3 l\u1EAFp \u0111\u1EB7t m\xE1y m\xF3c.",
    colorName: "Xanh Ng\u1ECDc Makita",
    colorHex: "#0D9488",
    versionLabel: "DTW300 \xB7 4 C\u1EA5p L\u1EF1c",
    featuredGroup: "may-siet-bulong",
    showcaseTag: "Makita",
    highlights: { powerOrVoltage: "Pin 18V LXT", performance: "330 Nm \xB7 M\u1EDF t\u1ED1i \u0111a 580 Nm", weight: "1.5 kg" },
    specs: [{ label: "\u0110\u1EA7u kh\u1EA9u", value: "1/2 inch (12.7mm)" }],
    variants: [
      { id: "iw-makita-01-body", label: "Ch\u1EC9 th\xE2n m\xE1y (Xanh Ng\u1ECDc)", price: 395e4, originalPrice: 445e4, inStock: true, sku: "MK-DTW300Z", colorName: "Xanh Ng\u1ECDc", colorHex: "#0D9488" },
      { id: "iw-makita-01-kit", label: "Full b\u1ED9 + 2 Pin 5.0Ah + S\u1EA1c nhanh", price: 639e4, originalPrice: 715e4, inStock: true, sku: "MK-DTW300RTJ", colorName: "Xanh Ng\u1ECDc", colorHex: "#0D9488" }
    ],
    recommendedFor: "Ti\u1EC7m s\u1EEDa xe tay ga, gara \xF4 t\xF4, l\u1EAFp d\u1EF1ng khung th\xE9p"
  },
  {
    id: "iw-dekton-01",
    slug: "may-siet-bulong-dekton-m21-iw550pro",
    sku: "DK-IW550PRO",
    name: "M\xE1y si\u1EBFt bu l\xF4ng Dekton M21-IW550Pro (L\u1EF1c m\u1EDF 550 Nm \xB7 3 M\xE0u)",
    brand: "Dekton",
    categoryId: "dung-cu-dung-pin",
    subCategory: "M\xE1y si\u1EBFt bu l\xF4ng",
    powerSource: "pin",
    visualKind: "impact-wrench",
    price: 168e4,
    originalPrice: 199e4,
    rating: 4.9,
    reviewCount: 169,
    viewCount: 3340,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Dekton",
    inStock: true,
    statusLabel: "Deal h\u1EDDi \xB7 3 m\xE0u v\u1ECF",
    shortSummary: '\u0110\u1EA7u kh\u1EA9u 1/2" ch\u1EAFc ch\u1EAFn, m\u1EDF \u1ED1c b\xE1nh xe 4-7 ch\u1ED7 & \u1ED1c n\u1ED3i xe tay ga trong 1 n\u1ED1t nh\u1EA1c.',
    description: "Phi\xEAn b\u1EA3n 550Pro th\u1EBF h\u1EC7 m\u1EDBi c\u1EA3i ti\u1EBFn m\u1EA1ch c\xF4ng su\u1EA5t t\u1EA3n nhi\u1EC7t t\u1ED1t v\xE0 3 m\u1EE9c t\u1ED1c \u0111\u1ED9 \u0111i\u1EC7n t\u1EED.",
    colorName: "Xanh D\u01B0\u01A1ng",
    colorHex: "#2563EB",
    versionLabel: "IW550 Pro \xB7 3 M\xE0u",
    featuredGroup: "may-siet-bulong",
    isDailyDeal: true,
    showcaseTag: "Dekton",
    highlights: { powerOrVoltage: "Pin 21V M21", performance: '550 Nm \xB7 \u0110\u1EA7u 1/2"', weight: "1.65 kg" },
    specs: [{ label: "L\u1EF1c m\u1EDF \u1ED1c", value: "550 Nm" }],
    variants: [
      { id: "iw-dekton-blue", label: "Th\xE2n m\xE1y m\xE0u Xanh D\u01B0\u01A1ng", price: 168e4, originalPrice: 199e4, inStock: true, sku: "DK-IW550-BL", colorName: "Xanh D\u01B0\u01A1ng", colorHex: "#2563EB" },
      { id: "iw-dekton-olive", label: "Th\xE2n m\xE1y m\xE0u X\xE1m R\xEAu", price: 172e4, originalPrice: 204e4, inStock: true, sku: "DK-IW550-OL", colorName: "X\xE1m R\xEAu", colorHex: "#4D7C0F" },
      { id: "iw-dekton-red", label: "Th\xE2n m\xE1y m\xE0u \u0110\u1ECF + 2 Pin 4.0Ah", price: 279e4, originalPrice: 325e4, inStock: true, sku: "DK-IW550-RD", colorName: "\u0110\u1ECF \u0110en", colorHex: "#DC2626" }
    ],
    recommendedFor: "Gara \xF4 t\xF4, ti\u1EC7m s\u1EEDa xe m\xE1y, \u0111\u1ED9i thi c\xF4ng gi\xE0n gi\xE1o"
  },
  {
    id: "iw-milwaukee-01",
    slug: "may-siet-bulong-milwaukee-m18-fmtiw2f12",
    sku: "MK-FMTIW2F12",
    name: "M\xE1y si\u1EBFt bu l\xF4ng t\u1EA7m trung Milwaukee M18 FMTIW2F12 (881 Nm)",
    brand: "Milwaukee",
    categoryId: "dung-cu-dung-pin",
    subCategory: "M\xE1y si\u1EBFt bu l\xF4ng",
    powerSource: "pin",
    visualKind: "impact-wrench",
    price: 525e4,
    originalPrice: 59e5,
    rating: 5,
    reviewCount: 93,
    viewCount: 2940,
    warrantyMonths: 24,
    origin: "Ch\xEDnh h\xE3ng Milwaukee",
    inStock: true,
    statusLabel: "L\u1EF1c th\xE1o 881 Nm",
    shortSummary: "Nh\u1ECF g\u1ECDn ch\u1EC9 152mm nh\u01B0ng l\u1EF1c th\xE1o l\xEAn t\u1EDBi 881 Nm, 3 \u0111\xE8n LED quanh \u0111\u1EA7u tr\u1EE5c kh\xF4ng b\xF3ng m\u1EDD.",
    description: "S\xFAng m\u1EDF bulong th\u1EBF h\u1EC7 2 c\u1EE7a Milwaukee t\u1ED1i \u01B0u cho g\u1EA7m xe \xF4 t\xF4 v\xE0 m\xE1y m\xF3c c\xF4ng nghi\u1EC7p n\u1EB7ng.",
    colorName: "\u0110\u1ECF Milwaukee",
    colorHex: "#DC2626",
    versionLabel: "Fuel Gen 2 \xB7 881Nm",
    featuredGroup: "may-siet-bulong",
    showcaseTag: "Milwaukee",
    highlights: { powerOrVoltage: "Pin 18V Fuel", performance: "Si\u1EBFt 745Nm \xB7 Th\xE1o 881Nm", weight: "1.6 kg" },
    specs: [{ label: "\u0110\u1EA7u kh\u1EA9u", value: "1/2 inch Friction Ring" }],
    variants: [
      { id: "iw-mw-body", label: "Ch\u1EC9 th\xE2n m\xE1y M18 FMTIW2F12", price: 525e4, originalPrice: 59e5, inStock: true, sku: "MK-FMTIW2-0" },
      { id: "iw-mw-kit", label: "Full b\u1ED9 + 2 Pin 5.0Ah + S\u1EA1c nhanh", price: 799e4, originalPrice: 889e4, inStock: true, sku: "MK-FMTIW2-502X" }
    ],
    recommendedFor: "Gara \xF4 t\xF4 t\u1EA3i nh\u1EB9, b\u1EA3o tr\xEC m\xE1y c\xF4ng nghi\u1EC7p n\u1EB7ng"
  },
  {
    id: "iw-dewalt-01",
    slug: "may-siet-bulong-dewalt-dcf921-20v",
    sku: "DW-DCF921",
    name: "M\xE1y si\u1EBFt bu l\xF4ng DeWalt DCF921 Atomic 20V Max (L\u1EF1c m\u1EDF 610 Nm)",
    brand: "DeWalt",
    categoryId: "dung-cu-dung-pin",
    subCategory: "M\xE1y si\u1EBFt bu l\xF4ng",
    powerSource: "pin",
    visualKind: "impact-wrench",
    price: 345e4,
    originalPrice: 389e4,
    rating: 4.9,
    reviewCount: 84,
    viewCount: 2520,
    warrantyMonths: 36,
    origin: "Ch\xEDnh h\xE3ng DeWalt",
    inStock: true,
    statusLabel: "Atomic Si\xEAu G\u1ECDn",
    shortSummary: "Th\xE2n ng\u1EAFn ch\u1EC9 125mm d\u1EC5 lu\u1ED3n h\u1ED1c b\xE1nh xe, t\xEDch h\u1EE3p ch\u1EBF \u0111\u1ED9 Precision Wrench ch\u1ED1ng tu\xF4n ren.",
    description: "DeWalt DCF921 c\xE2n b\u1EB1ng tuy\u1EC7t v\u1EDDi gi\u1EEFa k\xEDch th\u01B0\u1EDBc nh\u1ECF g\u1ECDn v\xE0 l\u1EF1c m\u1EDF bulong 610 Nm m\u1EA1nh m\u1EBD.",
    colorName: "V\xE0ng \u0110en DeWalt",
    colorHex: "#EAB308",
    versionLabel: "Atomic 20V \xB7 BH 36T",
    featuredGroup: "may-siet-bulong",
    showcaseTag: "DeWalt",
    highlights: { powerOrVoltage: "Pin 20V Atomic", performance: "Si\u1EBFt 406Nm \xB7 Th\xE1o 610Nm", weight: "1.1 kg" },
    specs: [{ label: "Chi\u1EC1u d\xE0i th\xE2n", value: "125 mm" }],
    variants: [
      { id: "iw-dw-body", label: "Ch\u1EC9 th\xE2n m\xE1y DCF921N", price: 345e4, originalPrice: 389e4, inStock: true, sku: "DW-DCF921N" },
      { id: "iw-dw-kit", label: "Full b\u1ED9 + 2 Pin 4.0Ah + T\xFAi v\u1EA3i", price: 549e4, originalPrice: 615e4, inStock: true, sku: "DW-DCF921M2" }
    ],
    recommendedFor: "Th\u1EE3 m\xE1y \xF4 t\xF4, xe m\xE1y v\xE0 l\u1EAFp \u0111\u1EB7t thi\u1EBFt b\u1ECB c\xF4ng nghi\u1EC7p"
  },
  // ================= MÁY HÚT BỤI (STANLEY, DEKTON, DEWALT, HUKAN, DCA) =================
  {
    id: "vc-stanley-01",
    slug: "may-hut-bui-kho-uot-stanley-sl19417-6",
    sku: "ST-SL19417-6",
    name: "M\xE1y h\xFAt b\u1EE5i kh\xF4 & \u01B0\u1EDBt th\xF9ng Inox 23L Stanley SL19417-6 (4.5 HP \xB7 Th\u1ED5i b\u1EE5i)",
    brand: "Stanley",
    categoryId: "dung-cu-dung-dien",
    subCategory: "M\xE1y h\xFAt b\u1EE5i c\xF4ng nghi\u1EC7p",
    powerSource: "dien",
    visualKind: "vacuum",
    price: 239e4,
    originalPrice: 279e4,
    rating: 4.9,
    reviewCount: 147,
    viewCount: 3120,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Stanley M\u1EF9",
    inStock: true,
    statusLabel: "H\xFAt kh\xF4, \u01B0\u1EDBt & Th\u1ED5i b\u1EE5i",
    shortSummary: "Th\xF9ng Inox kh\xF4ng g\u1EC9 23 l\xEDt, l\u1EF1c h\xFAt m\u1EA1nh h\xFAt s\u1EA1ch m\xF9n c\u01B0a, b\u1EE5i xi m\u0103ng v\xE0 n\u01B0\u1EDBc.",
    description: "Stanley SL19417-6 c\xF3 b\xE1nh xe xoay 360 \u0111\u1ED9, d\xE2y \u0111i\u1EC7n d\xE0i 3m v\xE0 b\u1ED9 l\u1ECDc HEPA c\xF3 th\u1EC3 gi\u1EB7t t\xE1i s\u1EED d\u1EE5ng.",
    colorName: "V\xE0ng \u0110en Stanley",
    colorHex: "#F59E0B",
    versionLabel: "Th\xF9ng Inox 23L \xB7 4.5HP",
    featuredGroup: "may-hut-bui",
    showcaseTag: "Stanley",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 4.5 HP", performance: "B\xECnh 23L \xB7 Kh\xF4 & \u01AF\u1EDBt", weight: "6.8 kg" },
    specs: [{ label: "Dung t\xEDch b\xECnh", value: "23 L\xEDt (Th\xE9p kh\xF4ng g\u1EC9)" }],
    variants: [
      { id: "vc-stanley-23l", label: "B\u1EA3n 23 L\xEDt Th\xF9ng Inox", price: 239e4, originalPrice: 279e4, inStock: true, sku: "ST-SL19417-6" },
      { id: "vc-stanley-30l", label: "B\u1EA3n 30 L\xEDt C\xF4ng su\u1EA5t l\u1EDBn 5.0HP", price: 299e4, originalPrice: 349e4, inStock: true, sku: "ST-SL19501" }
    ],
    recommendedFor: "Ti\u1EC7m r\u1EEDa xe, x\u01B0\u1EDFng m\u1ED9c, v\u1EC7 sinh c\xF4ng tr\xECnh sau x\xE2y d\u1EF1ng"
  },
  {
    id: "vc-dekton-01",
    slug: "may-hut-bui-pin-m21-dekton-hb2101",
    sku: "DK-M21-HB2101",
    name: "M\xE1y h\xFAt b\u1EE5i d\xF9ng pin 21V Dekton M21-HB2101 (H\xFAt c\u1EF1c \xEAm \xB7 L\xF5i HEPA)",
    brand: "Dekton",
    categoryId: "dung-cu-dung-pin",
    subCategory: "M\xE1y h\xFAt b\u1EE5i c\xF4ng nghi\u1EC7p",
    powerSource: "pin",
    visualKind: "vacuum",
    price: 98e4,
    originalPrice: 118e4,
    rating: 4.8,
    reviewCount: 109,
    viewCount: 2540,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Dekton",
    inStock: true,
    statusLabel: "D\xF9ng chung pin M21",
    shortSummary: "Kh\xF4ng d\xE2y v\u01B0\u1EDBng v\xEDu, k\xE8m \u1ED1ng n\u1ED1i d\xE0i h\xFAt s\xE0n \xF4 t\xF4, b\u1EE5i khoan t\u01B0\u1EDDng v\xE0 khe t\u1EE7.",
    description: "M\xE1y h\xFAt b\u1EE5i c\u1EA7m tay ch\xE2n pin ph\u1ED5 th\xF4ng Dekton g\u1ECDn nh\u1EB9, d\u1EC5 \u0111\u1ED5 b\u1EE5i ch\u1EC9 v\u1EDBi m\u1ED9t n\xFAt b\u1EA5m.",
    colorName: "Xanh D\u01B0\u01A1ng",
    colorHex: "#2563EB",
    versionLabel: "Pin M21 \xB7 18kPa",
    featuredGroup: "may-hut-bui",
    showcaseTag: "Dekton",
    highlights: { powerOrVoltage: "Pin 21V M21", performance: "L\u1EF1c h\xFAt 18.000 Pa", weight: "1.3 kg" },
    specs: [{ label: "B\u1ED9 l\u1ECDc", value: "HEPA c\xF3 th\u1EC3 r\u1EEDa n\u01B0\u1EDBc" }],
    variants: [
      { id: "vc-dekton-body", label: "Th\xE2n m\xE1y + B\u1ED9 4 \u0111\u1EA7u h\xFAt", price: 98e4, originalPrice: 118e4, inStock: true, sku: "DK-HB2101-BODY" },
      { id: "vc-dekton-kit", label: "M\xE1y + 1 Pin 4.0Ah + S\u1EA1c nhanh", price: 158e4, originalPrice: 185e4, inStock: true, sku: "DK-HB2101-KIT" }
    ],
    recommendedFor: "H\xFAt b\u1EE5i khoan l\u1EAFp \u0111i\u1EC1u h\xF2a, v\u1EC7 sinh n\u1ED9i th\u1EA5t \xF4 t\xF4 & gia \u0111\xECnh"
  },
  {
    id: "vc-dewalt-01",
    slug: "may-hut-bui-pin-dewalt-dcv501ln",
    sku: "DW-DCV501LN",
    name: "M\xE1y h\xFAt b\u1EE5i c\u1EA7m tay DeWalt DCV501LN 20V Max (L\u1ECDc HEPA \u0111\u1EA1t chu\u1EA9n L-Class)",
    brand: "DeWalt",
    categoryId: "dung-cu-dung-pin",
    subCategory: "M\xE1y h\xFAt b\u1EE5i c\xF4ng nghi\u1EC7p",
    powerSource: "pin",
    visualKind: "vacuum",
    price: 325e4,
    originalPrice: 369e4,
    rating: 4.9,
    reviewCount: 68,
    viewCount: 2210,
    warrantyMonths: 36,
    origin: "Ch\xEDnh h\xE3ng DeWalt",
    inStock: true,
    statusLabel: "Chu\u1EA9n L-Class \xB7 BH 36T",
    shortSummary: "\u0110\xE8n LED chi\u1EBFu g\xF3c t\u1ED1i, l\u1ECDc \u0111\u01B0\u1EE3c 99.97% b\u1EE5i m\u1ECBn th\u1EA1ch cao v\xE0 b\u1EE5i g\u1ED7 c\xF4ng nghi\u1EC7p.",
    description: "Trang b\u1ECB b\u1ED9 6 \u0111\u1EA7u h\xFAt chuy\xEAn nghi\u1EC7p k\xE8m t\xFAi \u0111eo g\u1ECDn g\xE0ng cho th\u1EE3 l\u1EAFp \u0111\u1EB7t c\xF4ng tr\xECnh s\u1EA1ch.",
    colorName: "V\xE0ng \u0110en DeWalt",
    colorHex: "#EAB308",
    versionLabel: "20V L-Class \xB7 BH 36T",
    featuredGroup: "may-hut-bui",
    showcaseTag: "DeWalt",
    highlights: { powerOrVoltage: "Pin 20V Max", performance: "1.260 l\xEDt/ph\xFAt \xB7 HEPA", weight: "1.5 kg" },
    specs: [{ label: "Dung t\xEDch h\u1ED9p b\u1EE5i", value: "0.75 L\xEDt" }],
    variants: [
      { id: "vc-dewalt-body", label: "Th\xE2n m\xE1y + B\u1ED9 6 ph\u1EE5 ki\u1EC7n + T\xFAi \u0111eo", price: 325e4, originalPrice: 369e4, inStock: true, sku: "DW-DCV501LN" }
    ],
    recommendedFor: "Th\u1EE3 l\u1EAFp \u0111\u1EB7t n\u1ED9i th\u1EA5t cao c\u1EA5p, v\u1EC7 sinh c\xF4ng tr\xECnh s\u1EA1ch"
  },
  {
    id: "vc-hukan-01",
    slug: "may-hut-bui-thoi-bui-pin-hukan-hk-vc21",
    sku: "HK-VC21",
    name: "M\xE1y h\xFAt b\u1EE5i & th\u1ED5i b\u1EE5i pin 21V Hukan G2-VC21 (2 trong 1 \xB7 15 l\xEDt)",
    brand: "Hukan",
    categoryId: "dung-cu-dung-pin",
    subCategory: "M\xE1y h\xFAt b\u1EE5i c\xF4ng nghi\u1EC7p",
    powerSource: "pin",
    visualKind: "vacuum",
    price: 159e4,
    originalPrice: 189e4,
    rating: 4.8,
    reviewCount: 77,
    viewCount: 1980,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Hukan",
    inStock: true,
    statusLabel: "V\u1EEBa h\xFAt v\u1EEBa th\u1ED5i ti\u1EC7n l\u1EE3i",
    shortSummary: "Th\xF9ng ch\u1EE9a 15 l\xEDt di \u0111\u1ED9ng ch\u1EA1y pin M21, h\xFAt s\u1EA1ch b\u1EE5i kh\xF4 & n\u01B0\u1EDBc n\u01A1i kh\xF4ng c\xF3 \u1ED5 \u0111i\u1EC7n.",
    description: "Ph\xF9 h\u1EE3p cho \u0111\u1ED9i v\u1EC7 sinh n\u1ED9i th\u1EA5t \xF4 t\xF4 t\u1EADn n\u01A1i ho\u1EB7c x\u01B0\u1EDFng m\u1ED9c l\u01B0u \u0111\u1ED9ng.",
    colorName: "V\xE0ng Cam Hukan",
    colorHex: "#D97706",
    versionLabel: "Th\xF9ng 15L \xB7 Pin 21V",
    featuredGroup: "may-hut-bui",
    showcaseTag: "Hukan",
    highlights: { powerOrVoltage: "Pin 21V M21", performance: "B\xECnh 15L \xB7 H\xFAt & Th\u1ED5i", weight: "3.9 kg" },
    specs: [{ label: "Ch\u1EBF \u0111\u1ED9", value: "H\xFAt kh\xF4 / H\xFAt \u01B0\u1EDBt / Th\u1ED5i gi\xF3" }],
    variants: [
      { id: "vc-hukan-body", label: "Th\xE2n m\xE1y th\xF9ng 15L + \u1ED0ng nh\xFAn 2m", price: 159e4, originalPrice: 189e4, inStock: true, sku: "HK-VC21" }
    ],
    recommendedFor: "V\u1EC7 sinh c\xF4ng tr\xECnh ch\u01B0a c\u1EA5p \u0111i\u1EC7n, d\u1ECDn kho b\xE3i"
  },
  {
    id: "vc-dca-01",
    slug: "may-hut-bui-cong-nghiep-dca-avc30",
    sku: "DCA-AVC30",
    name: "M\xE1y h\xFAt b\u1EE5i c\xF4ng nghi\u1EC7p 30 L\xEDt DCA AVC30 (1400W \xB7 K\u1EBFt n\u1ED1i m\xE1y m\xE0i/c\u1EAFt)",
    brand: "DCA",
    categoryId: "dung-cu-dung-dien",
    subCategory: "M\xE1y h\xFAt b\u1EE5i c\xF4ng nghi\u1EC7p",
    powerSource: "dien",
    visualKind: "vacuum",
    price: 265e4,
    originalPrice: 305e4,
    rating: 4.8,
    reviewCount: 83,
    viewCount: 2410,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng DCA",
    inStock: true,
    statusLabel: "C\xF3 \u1ED5 c\u1EAFm \u0111\u1ED3ng b\u1ED9 m\xE1y c\u1EAFt",
    shortSummary: "C\u1EAFm tr\u1EF1c ti\u1EBFp m\xE1y c\u1EAFt/m\xE1y ch\xE0 t\u01B0\u1EDDng v\xE0o th\xE2n m\xE1y h\xFAt b\u1EE5i, t\u1EF1 ch\u1EA1y khi b\xF3p c\xF2 m\xE1y c\u1EAFt.",
    description: "Gi\u1EA3i ph\xE1p gi\u1EA3m 90% b\u1EE5i m\u1ECBn khi c\u1EAFt r\xE3nh t\u01B0\u1EDDng \u0111i\u1EC7n n\u01B0\u1EDBc ho\u1EB7c ch\xE0 nh\xE1m g\u1ED7.",
    colorName: "Xanh L\xE1 DCA",
    colorHex: "#16A34A",
    versionLabel: "AVC30 \xB7 \u1ED4 c\u1EAFm \u0111\u1ED3ng b\u1ED9",
    featuredGroup: "may-hut-bui",
    showcaseTag: "DCA",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 1.400W", performance: "B\xECnh 30L \xB7 18 kPa", weight: "8.4 kg" },
    specs: [{ label: "\u1ED4 c\u1EAFm ph\u1EE5 tr\u1EE3", value: "T\u1ED1i \u0111a 2.000W \u0111\u1ED3ng b\u1ED9 m\xE1y c\xF4ng c\u1EE5" }],
    variants: [
      { id: "vc-dca-30", label: "M\xE1y DCA AVC30 th\xF9ng 30 l\xEDt", price: 265e4, originalPrice: 305e4, inStock: true, sku: "DCA-AVC30" }
    ],
    recommendedFor: "Th\u1EE3 c\u1EAFt r\xE3nh t\u01B0\u1EDDng \u0111i\u1EC7n n\u01B0\u1EDBc, x\u01B0\u1EDFng g\u1ED7 & ch\xE0 s\u01A1n b\u1EA3"
  },
  // ================= CÁC DANH MỤC NỔI BẬT CÒN LẠI (ĐỤC BÊ TÔNG, CẮT SẮT, LÀM VƯỜN, PIN SẠC, ĐỒ NGHỀ) =================
  {
    id: "dm-dck-01",
    slug: "may-duc-be-tong-17mm-dck-kzg06-6",
    sku: "DCK-KZG06-6",
    name: "M\xE1y \u0111\u1EE5c b\xEA t\xF4ng 17mm DCK KZG06-6 (1.350W \xB7 L\u1EF1c \u0111\u1EADp 15 Joules)",
    brand: "DCK",
    categoryId: "dung-cu-dung-dien",
    subCategory: "Khoan b\xEA t\xF4ng",
    powerSource: "dien",
    visualKind: "demolition",
    price: 219e4,
    originalPrice: 255e4,
    rating: 4.9,
    reviewCount: 118,
    viewCount: 2680,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng DCK",
    inStock: true,
    statusLabel: "T\u1EB7ng 2 m\u0169i \u0111\u1EE5c nh\u1ECDn/d\u1EB9p",
    shortSummary: "\u0110\u1EA7u g\xE0i l\u1EE5c gi\xE1c 17mm ch\u1ECBu l\u1EF1c cao, \u0111\u1EE5c ph\xE1 n\u1EC1n g\u1EA1ch & b\xEA t\xF4ng nhanh kh\xF4ng n\xF3ng m\xE1y.",
    description: "H\u1ED9p s\u1ED1 nh\xF4m t\u1EA3n nhi\u1EC7t nhanh, tay c\u1EA7m ph\u1EE5 xoay 360 \u0111\u1ED9 ch\u1ED1ng rung t\u1ED1t cho th\u1EE3 x\xE2y d\u1EF1ng.",
    colorName: "Cam \u0110en DCK",
    colorHex: "#EA580C",
    versionLabel: "KZG06 \xB7 Vali S\u1EAFt",
    featuredGroup: "may-duc-be-tong",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 1.350W", performance: "15J \xB7 3.900 l\u1EA7n/ph\xFAt", weight: "6.2 kg" },
    specs: [{ label: "Chu\u1EA9n m\u0169i \u0111\u1EE5c", value: "L\u1EE5c gi\xE1c 17mm" }],
    variants: [
      { id: "dm-dck-01-box", label: "Vali s\u1EAFt + 2 M\u0169i \u0111\u1EE5c 17mm", price: 219e4, originalPrice: 255e4, inStock: true, sku: "DCK-KZG06-6" }
    ],
    recommendedFor: "Th\u1EE3 \u0111\u1EE5c ph\xE1 b\xEA t\xF4ng, \u0111i \u1ED1ng n\u01B0\u1EDBc \xE2m t\u01B0\u1EDDng, c\u1EA3i t\u1EA1o nh\xE0"
  },
  {
    id: "cs-makita-01",
    slug: "may-cat-sat-ban-355mm-makita-lw1401",
    sku: "MT-LW1401",
    name: "M\xE1y c\u1EAFt s\u1EAFt b\xE0n 355mm Makita LW1401 (2.200W \xB7 C\u1EAFt th\xE9p h\u1ED9p ch\xEDnh x\xE1c)",
    brand: "Makita",
    categoryId: "dung-cu-dung-dien",
    subCategory: "M\xE1y c\u1EAFt s\u1EAFt",
    powerSource: "dien",
    visualKind: "chop-saw",
    price: 369e4,
    originalPrice: 419e4,
    rating: 4.9,
    reviewCount: 144,
    viewCount: 3010,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Makita",
    inStock: true,
    statusLabel: "Ch\xEDnh x\xE1c g\xF3c 45\xB0 & 90\xB0",
    shortSummary: "Ch\xE2n \u0111\u1EBF th\xE9p d\xE0y v\u1EEFng ch\u1EAFc kh\xF4ng rung l\u1EAFc, \xEA t\xF4 k\u1EB9p ph\xF4i th\xE1o nhanh kh\xF4ng c\u1EA7n c\u1EDD l\xEA.",
    description: "M\xE1y c\u1EAFt s\u1EAFt b\xE0n 355mm c\xF4ng su\u1EA5t l\u1EDBn 2.200W c\u1EAFt ng\u1ECDt s\u1EAFt h\u1ED9p, s\u1EAFt V v\xE0 th\xE9p tr\xF2n \u0111\u1EB7c.",
    colorName: "Xanh Ng\u1ECDc Makita",
    colorHex: "#0D9488",
    versionLabel: "LW1401 \xB7 355mm",
    featuredGroup: "may-cat-sat",
    isDailyDeal: true,
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 2.200W", performance: "\u0110\u0129a 355mm \xB7 3.800 v/p", weight: "17 kg" },
    specs: [{ label: "\u0110\u01B0\u1EDDng k\xEDnh l\u01B0\u1EE1i c\u1EAFt", value: "355 mm" }],
    variants: [
      { id: "cs-makita-01-std", label: "M\xE1y + 1 \u0110\u0129a c\u1EAFt s\u1EAFt Makita 355mm", price: 369e4, originalPrice: 419e4, inStock: true, sku: "MT-LW1401" }
    ],
    recommendedFor: "X\u01B0\u1EDFng c\u01A1 kh\xED c\u1EEDa s\u1EAFt, m\xE1i hi\xEAn, gia c\xF4ng khung k\u1EC7"
  },
  {
    id: "gd-hukan-01",
    slug: "may-cua-xich-tia-canh-pin-hukan-hk-cs600",
    sku: "HK-CS600",
    name: "M\xE1y c\u01B0a x\xEDch t\u1EC9a c\xE0nh c\u1EA7m tay d\xF9ng pin 21V Hukan (Lam 6 inch \xB7 B\u01A1m nh\u1EDBt t\u1EF1 \u0111\u1ED9ng)",
    brand: "Hukan",
    categoryId: "dung-cu-dung-pin",
    subCategory: "D\u1EE5ng c\u1EE5 l\xE0m v\u01B0\u1EDDn",
    powerSource: "pin",
    visualKind: "garden",
    price: 129e4,
    originalPrice: 155e4,
    rating: 4.9,
    reviewCount: 127,
    viewCount: 2740,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Hukan",
    inStock: true,
    statusLabel: "Nh\u1EB9 ch\u1EC9 1.2kg \xB7 C\u1EAFt 1 tay",
    shortSummary: "C\u1EAFt nh\xE1nh c\xE2y \u0103n tr\xE1i \u0111\u01B0\u1EDDng k\xEDnh \u0111\u1EBFn 12cm nh\u1EB9 nh\xE0ng, c\xF3 b\xECnh tra nh\u1EDBt t\u1EF1 \u0111\u1ED9ng b\u1EA3o v\u1EC7 x\xEDch.",
    description: "Thi\u1EBFt k\u1EBF nh\u1ECF g\u1ECDn ph\xF9 h\u1EE3p c\u1EA3 ng\u01B0\u1EDDi l\u1EDBn tu\u1ED5i ch\u0103m s\xF3c v\u01B0\u1EDDn c\xE2y c\u1EA3nh, v\u01B0\u1EDDn b\u01B0\u1EDFi, s\u1EA7u ri\xEAng.",
    colorName: "V\xE0ng Cam Hukan",
    colorHex: "#D97706",
    versionLabel: "Lam 6 Inch \xB7 2 Pin",
    featuredGroup: "dung-cu-lam-vuon",
    highlights: { powerOrVoltage: "Pin 21V M21", performance: "Lam 15cm \xB7 T\u1EF1 b\u01A1m nh\u1EDBt", weight: "1.2 kg" },
    specs: [{ label: "Chi\u1EC1u d\xE0i lam x\xEDch", value: "6 inch (150mm)" }],
    variants: [
      { id: "gd-hukan-01-kit", label: "Full b\u1ED9 M\xE1y + 2 Pin + 2 X\xEDch + S\u1EA1c", price: 129e4, originalPrice: 155e4, inStock: true, sku: "HK-CS600-KIT" }
    ],
    recommendedFor: "L\xE0m v\u01B0\u1EDDn gia \u0111\xECnh, t\u1EC9a c\xE0nh c\xE2y \u0103n tr\xE1i v\xE0 d\u1ECDn c\xE0nh kh\xF4"
  },
  {
    id: "bt-dekton-01",
    slug: "pin-dong-xa-cao-dekton-m21-b4000plus-va-sac-nhanh",
    sku: "DK-B4000-SET",
    name: "Combo Pin 21V 4.0Ah V\u1ECF ch\u1ED1ng ch\xE1y Dekton M21-B4000Plus + S\u1EA1c nhanh S40",
    brand: "Dekton",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Pin & S\u1EA1c",
    powerSource: "pin",
    visualKind: "battery",
    price: 99e4,
    originalPrice: 122e4,
    rating: 4.9,
    reviewCount: 231,
    viewCount: 3880,
    warrantyMonths: 12,
    origin: "Cell pin EVE d\xF2ng x\u1EA3 cao",
    inStock: true,
    statusLabel: "T\u01B0\u01A1ng th\xEDch ch\xE2n Makita M21",
    shortSummary: "V\u1ECF nh\u1EF1a ch\u1ED1ng va \u0111\u1EADp ch\u1ECBu nhi\u1EC7t cao, \u0111\xE8n LED b\xE1o v\u1EA1ch pin 2 b\xEAn ti\u1EC7n quan s\xE1t.",
    description: "D\xF9ng chung cho to\xE0n b\u1ED9 m\xE1y khoan, m\xE1y m\xE0i, m\xE1y si\u1EBFt bulong ch\xE2n pin ph\u1ED5 th\xF4ng Makita/Dekton/Hukan.",
    colorName: "Xanh D\u01B0\u01A1ng",
    colorHex: "#2563EB",
    versionLabel: "4.0Ah \xB7 V\u1ECF Ch\u1ED1ng Ch\xE1y",
    featuredGroup: "pin-va-sac",
    highlights: { powerOrVoltage: "21V 4.0Ah (10 Cell)", performance: "S\u1EA1c \u0111\u1EA7y trong 55 ph\xFAt", weight: "0.68 kg" },
    specs: [{ label: "Chu\u1EA9n ch\xE2n pin", value: "Ph\u1ED5 th\xF4ng M21 (40mm)" }],
    variants: [
      { id: "bt-dekton-blue", label: "M\xE0u Xanh D\u01B0\u01A1ng (1 Pin 4.0Ah + S\u1EA1c S40)", price: 99e4, originalPrice: 122e4, inStock: true, sku: "DK-B4000-BL", colorName: "Xanh D\u01B0\u01A1ng", colorHex: "#2563EB" },
      { id: "bt-dekton-olive", label: "M\xE0u X\xE1m R\xEAu (1 Pin 5.0Ah + S\u1EA1c S40)", price: 119e4, originalPrice: 145e4, inStock: true, sku: "DK-B5000-OL", colorName: "X\xE1m R\xEAu", colorHex: "#4D7C0F" }
    ],
    recommendedFor: "B\u1ED5 sung pin d\u1EF1 ph\xF2ng cho th\u1EE3 s\u1EED d\u1EE5ng h\u1EC7 sinh th\xE1i pin ph\u1ED5 th\xF4ng M21"
  },
  {
    id: "ht-stanley-01",
    slug: "bo-kim-dien-va-tua-vit-cach-dien-1000v-stanley",
    sku: "ST-INS-7PC",
    name: "B\u1ED9 7 K\xECm & Tua v\xEDt c\xE1ch \u0111i\u1EC7n 1000V chu\u1EA9n VDE Stanley (An to\xE0n \u0111i\u1EC7n l\u01B0\u1EDBi)",
    brand: "Stanley",
    categoryId: "dung-cu-cam-tay",
    subCategory: "K\xECm c\xE1ch \u0111i\u1EC7n",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 89e4,
    originalPrice: 105e4,
    rating: 4.9,
    reviewCount: 162,
    viewCount: 2790,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Stanley \xB7 Chu\u1EA9n VDE",
    inStock: true,
    statusLabel: "Ki\u1EC3m \u0111\u1ECBnh c\xE1ch \u0111i\u1EC7n 1000V",
    shortSummary: "Tay c\u1EA7m 2 l\u1EDBp ch\u1ED1ng tr\u01B0\u1EE3t, g\u1ED3m k\xECm \u0111i\u1EC7n, k\xECm c\u1EAFt, k\xECm nh\u1ECDn v\xE0 4 tua v\xEDt th\u1EED \u0111i\u1EC7n.",
    description: "\u0110\u1EA1t ch\u1EE9ng nh\u1EADn an to\xE0n \u0111i\u1EC7n IEC 60900 khi thao t\xE1c s\u1EEDa ch\u1EEFa t\u1EE7 \u0111i\u1EC7n d\xE2n d\u1EE5ng v\xE0 c\xF4ng nghi\u1EC7p.",
    colorName: "\u0110\u1ECF V\xE0ng VDE",
    colorHex: "#DC2626",
    versionLabel: "7 M\xF3n \xB7 C\xE1ch \u0110i\u1EC7n 1000V",
    featuredGroup: "do-nghe",
    showcaseTag: "K\xECm & Tua v\xEDt",
    highlights: { powerOrVoltage: "C\xE1ch \u0111i\u1EC7n 1000V VDE", performance: "Th\xE9p Cr-V t\xF4i c\u1EE9ng", weight: "1.35 kg" },
    specs: [{ label: "Th\xE0nh ph\u1EA7n", value: "3 K\xECm c\xE1ch \u0111i\u1EC7n + 3 Tua v\xEDt + 1 B\xFAt th\u1EED \u0111i\u1EC7n" }],
    variants: [
      { id: "ht-stanley-7pc", label: "B\u1ED9 7 m\xF3n chu\u1EA9n VDE c\xF3 t\xFAi cu\u1ED9n", price: 89e4, originalPrice: 105e4, inStock: true, sku: "ST-INS-7PC" }
    ],
    recommendedFor: "Th\u1EE3 \u0111i\u1EC7n d\xE2n d\u1EE5ng, k\u1EF9 thu\u1EADt vi\xEAn b\u1EA3o tr\xEC t\u1EE7 \u0111i\u1EC7n"
  },
  {
    id: "ht-milwaukee-01",
    slug: "thung-do-nghe-packout-va-bo-co-le-milwaukee",
    sku: "MW-PACK-SET",
    name: "Th\xF9ng \u0111\u1ED3 ngh\u1EC1 x\u1EBFp ch\u1ED3ng Milwaukee Packout + B\u1ED9 c\u1EDD l\xEA v\xF2ng mi\u1EC7ng 15 m\xF3n",
    brand: "Milwaukee",
    categoryId: "dung-cu-cam-tay",
    subCategory: "H\u1ED9p \u0111\u1ED3 ngh\u1EC1",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 295e4,
    originalPrice: 339e4,
    rating: 5,
    reviewCount: 94,
    viewCount: 2630,
    warrantyMonths: 24,
    origin: "Ch\xEDnh h\xE3ng Milwaukee",
    inStock: true,
    statusLabel: "Ch\u1ECBu t\u1EA3i 45kg \xB7 Kh\xE1ng n\u01B0\u1EDBc IP65",
    shortSummary: "Kh\xF3a c\xE0i m\xF4-\u0111un x\u1EBFp ch\u1ED3ng nhi\u1EC1u t\u1EA7ng ch\u1EAFc ch\u1EAFn, k\xE8m b\u1ED9 c\u1EDD l\xEA h\u1EC7 m\xE9t t\u1EEB 8\u201322mm.",
    description: "Gi\u1EA3i ph\xE1p c\u1EA5t gi\u1EEF & mang theo \u0111\u1ED3 ngh\u1EC1 chuy\xEAn nghi\u1EC7p kh\xF4ng th\u1EA5t l\u1EA1c t\u1EEBng chi ti\u1EBFt khi di chuy\u1EC3n.",
    colorName: "\u0110\u1ECF \u0110en Packout",
    colorHex: "#DC2626",
    versionLabel: "Packout IP65 + 15 C\u1EDD l\xEA",
    featuredGroup: "do-nghe",
    showcaseTag: "H\u1ED9p \u0111\u1ED3 ngh\u1EC1",
    highlights: { powerOrVoltage: "Nh\u1EF1a Polyme ch\u1ED1ng va \u0111\u1EADp", performance: "Kh\xE1ng n\u01B0\u1EDBc IP65 \xB7 15 m\xF3n", weight: "5.4 kg" },
    specs: [{ label: "T\u1EA3i tr\u1ECDng th\xF9ng", value: "45 kg" }],
    variants: [
      { id: "ht-mw-box", label: "Th\xF9ng Packout L\u1EDBn + B\u1ED9 15 c\u1EDD l\xEA", price: 295e4, originalPrice: 339e4, inStock: true, sku: "MW-PACK-SET" }
    ],
    recommendedFor: "K\u1EF9 s\u01B0 hi\u1EC7n tr\u01B0\u1EDDng, th\u1EE3 c\u01A1 kh\xED b\u1EA3o tr\xEC l\u01B0u \u0111\u1ED9ng"
  },
  // ================= PHỤ KIỆN BỔ TRỢ (MŨI KHOAN, ĐÁ MÀI & ĐÁ CẮT) =================
  {
    id: "acc-drill-bits-01",
    slug: "bo-32-mui-khoan-va-dau-van-vit-da-nang-bosch-x-line",
    sku: "BS-XLINE-32",
    name: "B\u1ED9 32 M\u0169i khoan & \u0110\u1EA7u v\u1EB7n v\xEDt \u0111a n\u0103ng Bosch X-Line (Khoan s\u1EAFt, g\u1ED7, t\u01B0\u1EDDng)",
    brand: "Bosch",
    categoryId: "dung-cu-cam-tay",
    subCategory: "Ph\u1EE5 ki\u1EC7n khoan",
    powerSource: "thucong",
    visualKind: "drill",
    price: 34e4,
    originalPrice: 42e4,
    rating: 4.9,
    reviewCount: 246,
    viewCount: 3150,
    warrantyMonths: 6,
    origin: "Ch\xEDnh h\xE3ng Bosch",
    inStock: true,
    statusLabel: "T\u01B0\u01A1ng th\xEDch m\u1ECDi m\xE1y khoan 10-13mm",
    shortSummary: "\u0110\u1EA7y \u0111\u1EE7 m\u0169i khoan s\u1EAFt HSS-TiN, m\u0169i khoan t\u01B0\u1EDDng h\u1EE3p kim, m\u0169i g\u1ED7 v\xE0 18 \u0111\u1EA7u v\xEDt PH/PZ/Torx.",
    description: "H\u1ED9p ph\u1EE5 ki\u1EC7n m\u0169i khoan Bosch X-Line 32 m\xF3n nh\u1ECF g\u1ECDn c\xF3 chia ng\u0103n r\xF5 c\u1EE1 mm, t\u01B0\u01A1ng th\xEDch v\u1EDBi m\u1ECDi d\xF2ng m\xE1y khoan pin v\xE0 m\xE1y khoan \u0111i\u1EC7n \u0111\u1EA7u k\u1EB9p 10mm \u2013 13mm.",
    colorName: "Xanh \u0110en Bosch",
    colorHex: "#1D4ED8",
    versionLabel: "H\u1ED9p 32 Chi Ti\u1EBFt X-Line",
    featuredGroup: "do-nghe",
    showcaseTag: "B\u1ED9 tu\xFDp c\u1EDD l\xEA",
    highlights: { powerOrVoltage: 'Chu\xF4i tr\xF2n & L\u1EE5c gi\xE1c 1/4"', performance: "Khoan t\u01B0\u1EDDng \xB7 S\u1EAFt \xB7 G\u1ED7", weight: "0.58 kg" },
    specs: [
      { label: "Th\xE0nh ph\u1EA7n", value: "M\u0169i khoan t\u01B0\u1EDDng 4-10mm, s\u1EAFt 2-8mm, g\u1ED7 3-8mm + 18 m\u0169i v\xEDt" },
      { label: "Chu\u1EA9n l\u1EAFp \u0111\u1EB7t", value: "\u0110\u1EA7u k\u1EB9p 10mm / 13mm & \u0111\u1EA7u l\u1EE5c gi\xE1c 6.35mm" }
    ],
    variants: [
      { id: "acc-drill-bits-32", label: "H\u1ED9p 32 m\xF3n Bosch X-Line ch\xEDnh h\xE3ng", price: 34e4, originalPrice: 42e4, inStock: true, sku: "BS-XLINE-32" }
    ],
    recommendedFor: "Mua k\xE8m m\xE1y khoan pin, m\xE1y khoan \u0111i\u1EC7n v\xE0 m\xE1y b\u1EAFt v\xEDt gia \u0111\xECnh/c\xF4ng tr\xECnh"
  },
  {
    id: "acc-grinder-disc-01",
    slug: "combo-10-da-cat-sat-va-5-da-mai-100mm-makita",
    sku: "MT-DISC-15PC",
    name: "Combo 10 \u0110\xE1 c\u1EAFt s\u1EAFt 100mm + 5 \u0110\xE1 m\xE0i d\xE0y Makita ch\xEDnh h\xE3ng (L\u1ED7 tr\u1EE5c 16mm)",
    brand: "Makita",
    categoryId: "dung-cu-dung-dien",
    subCategory: "Ph\u1EE5 ki\u1EC7n m\xE1y m\xE0i",
    powerSource: "thucong",
    visualKind: "grinder",
    price: 22e4,
    originalPrice: 28e4,
    rating: 4.9,
    reviewCount: 289,
    viewCount: 3420,
    warrantyMonths: 6,
    origin: "Ch\xEDnh h\xE3ng Makita",
    inStock: true,
    statusLabel: "\xCDt hao \u0111\xE1 \xB7 An to\xE0n 2 l\u1EDBp l\u01B0\u1EDBi",
    shortSummary: "\u0110\xE1 c\u1EAFt si\xEAu m\u1ECFng 1.0mm c\u1EAFt s\u1EAFt inox ng\u1ECDt \xEDt ba via, k\xE8m 5 \u0111\xE1 m\xE0i m\u1ED1i h\xE0n 6mm si\xEAu b\u1EC1n.",
    description: "Combo v\u1EADt t\u01B0 ti\xEAu hao chu\u1EA9n \u0111\u01B0\u1EDDng k\xEDnh 100mm (l\u1ED7 tr\u1EE5c 16mm), gia c\u01B0\u1EDDng s\u1EE3i th\u1EE7y tinh ch\u1ED1ng v\u1EE1 an to\xE0n khi ch\u1EA1y t\u1ED1c \u0111\u1ED9 11.000 \u2013 13.000 v\xF2ng/ph\xFAt.",
    colorName: "Xanh Ng\u1ECDc Makita",
    colorHex: "#0D9488",
    versionLabel: "Combo 15 Vi\xEAn \xB7 100mm",
    featuredGroup: "do-nghe",
    showcaseTag: "B\u1ED9 tu\xFDp c\u1EDD l\xEA",
    highlights: { powerOrVoltage: "\u0110\u01B0\u1EDDng k\xEDnh 100mm \xB7 Tr\u1EE5c 16mm", performance: "10 \u0110\xE1 c\u1EAFt + 5 \u0110\xE1 m\xE0i", weight: "1.1 kg" },
    specs: [
      { label: "K\xEDch th\u01B0\u1EDBc chu\u1EA9n", value: "100 x 1.0 x 16mm (C\u1EAFt) \xB7 100 x 6.0 x 16mm (M\xE0i)" },
      { label: "T\u1ED1c \u0111\u1ED9 t\u1ED1i \u0111a", value: "15.200 v\xF2ng/ph\xFAt (80 m/s)" }
    ],
    variants: [
      { id: "acc-grinder-15pc", label: "Combo 10 \u0110\xE1 c\u1EAFt + 5 \u0110\xE1 m\xE0i Makita 100mm", price: 22e4, originalPrice: 28e4, inStock: true, sku: "MT-DISC-15PC" }
    ],
    recommendedFor: "Mua k\xE8m m\xE1y m\xE0i g\xF3c 100mm, m\xE1y h\xE0n \u0111\u1EC3 c\u1EAFt s\u1EAFt v\xE0 m\xE0i l\xE0m s\u1EA1ch m\u1ED1i h\xE0n"
  }
];

// src/data/missingCatalogProducts.ts
var MISSING_CATALOG_PRODUCTS = [
  // ================= 1. THIẾT BỊ BẢO QUẢN & ĐỒ NGHỀ =================
  {
    id: "cat-storage-01",
    slug: "xe-day-do-nghe-3-tang-co-khi-total-tc22031",
    sku: "TT-TC22031",
    name: "Xe \u0110\u1EA9y \u0110\u1ED3 Ngh\u1EC1 3 T\u1EA7ng Th\xE9p S\u01A1n T\u0129nh \u0110i\u1EC7n Total TC22031",
    brand: "Total",
    categoryId: "dung-cu-cam-tay",
    subCategory: "Thi\u1EBFt b\u1ECB b\u1EA3o qu\u1EA3n \u0111\u1ED3 ngh\u1EC1",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 165e4,
    originalPrice: 192e4,
    rating: 4.8,
    reviewCount: 74,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "C\xF2n h\xE0ng \xB7 Ch\u1ECBu t\u1EA3i 150kg",
    featuredGroup: "do-nghe",
    showcaseTag: "H\u1ED9p \u0111\u1ED3 ngh\u1EC1",
    shortSummary: "Xe \u0111\u1EA9y \u0111\u1ED3 ngh\u1EC1 3 t\u1EA7ng th\xE9p d\xE0y, b\xE1nh xe xoay 360 \u0111\u1ED9 c\xF3 kh\xF3a phanh ti\u1EC7n l\u1EE3i.",
    description: "Gi\u1EA3i ph\xE1p s\u1EAFp x\u1EBFp d\u1EE5ng c\u1EE5 s\u1EEDa ch\u1EEFa g\u1ECDn g\xE0ng t\u1EA1i gara \xF4 t\xF4, x\u01B0\u1EDFng c\u01A1 kh\xED v\xE0 tr\u1EA1m b\u1EA3o tr\xEC.",
    highlights: { powerOrVoltage: "Th\xE9p s\u01A1n t\u0129nh \u0111i\u1EC7n", performance: "T\u1EA3i tr\u1ECDng 150 kg", weight: "13.5 kg" },
    specs: [
      { label: "S\u1ED1 t\u1EA7ng ch\u1EE9a", value: "3 khay th\xE9p s\xE2u 50mm + tay \u0111\u1EA9y" },
      { label: "B\xE1nh xe", value: "4 b\xE1nh PU ch\u1ECBu l\u1EF1c (2 b\xE1nh kh\xF3a)" }
    ],
    variants: [
      { id: "cat-storage-01-3t", label: "Xe \u0110\u1EA9y \u0110\u1ED3 Ngh\u1EC1 3 T\u1EA7ng (Ti\xEAu chu\u1EA9n)", price: 165e4, originalPrice: 192e4, inStock: true, sku: "TT-TC22031-3T" },
      { id: "cat-storage-01-drawer", label: "Xe \u0110\u1EA9y \u0110\u1ED3 Ngh\u1EC1 3 T\u1EA7ng + 1 Ng\u0103n K\xE9o Kh\xF3a", price: 215e4, originalPrice: 249e4, inStock: true, sku: "TT-TC22031-DR" }
    ],
    recommendedFor: "Gara s\u1EEDa xe, x\u01B0\u1EDFng c\u01A1 kh\xED, th\u1EE3 b\u1EA3o tr\xEC nh\xE0 m\xE1y"
  },
  {
    id: "cat-storage-02",
    slug: "tu-do-nghe-5-ngan-keo-khoa-trung-tam-total",
    sku: "TT-THRC01051",
    name: "T\u1EE7 \u0110\u1ED3 Ngh\u1EC1 5 Ng\u0103n K\xE9o Th\xE9p D\xE0y Kh\xF3a Trung T\xE2m Total THRC01051",
    brand: "Total",
    categoryId: "dung-cu-cam-tay",
    subCategory: "Thi\u1EBFt b\u1ECB b\u1EA3o qu\u1EA3n \u0111\u1ED3 ngh\u1EC1",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 549e4,
    originalPrice: 62e5,
    rating: 4.9,
    reviewCount: 41,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "Ray bi tr\u01B0\u1EE3t \xEAm",
    featuredGroup: "do-nghe",
    showcaseTag: "H\u1ED9p \u0111\u1ED3 ngh\u1EC1",
    shortSummary: "T\u1EE7 \u0111\u1ED3 ngh\u1EC1 5 ng\u0103n c\xF3 l\xF3t x\u1ED1p ch\u1ED1ng tr\u1EA7y, kh\xF3a an to\xE0n to\xE0n b\u1ED9 ng\u0103n k\xE9o.",
    description: "T\u1EE7 \u0111\u1ED3 ngh\u1EC1 chuy\xEAn nghi\u1EC7p k\xE8m k\u1EC7 \u0111\u1ED3 ngh\u1EC1 treo b\xEAn h\xF4ng gi\xFAp ph\xE2n lo\u1EA1i c\u1EDD l\xEA, tu\xFDp v\xE0 tua v\xEDt khoa h\u1ECDc.",
    highlights: { powerOrVoltage: "5 ng\u0103n ray bi", performance: "T\u1EA3i 35kg / ng\u0103n", weight: "38 kg" },
    specs: [
      { label: "K\xEDch th\u01B0\u1EDBc t\u1EE7", value: "680 x 458 x 860 mm" },
      { label: "Ph\u1EE5 ki\u1EC7n m\u1EDF r\u1ED9ng", value: "H\u1ED7 tr\u1EE3 g\u1EAFn th\xEAm K\u1EC7 \u0110\u1ED3 Ngh\u1EC1 treo h\xF4ng" }
    ],
    variants: [
      { id: "cat-storage-02-5d", label: "T\u1EE7 \u0110\u1ED3 Ngh\u1EC1 5 Ng\u0103n (Kh\xF4ng k\xE8m d\u1EE5ng c\u1EE5)", price: 549e4, originalPrice: 62e5, inStock: true, sku: "TT-THRC01051" },
      { id: "cat-storage-02-7d", label: "T\u1EE7 \u0110\u1ED3 Ngh\u1EC1 7 Ng\u0103n Chuy\xEAn Nghi\u1EC7p", price: 729e4, originalPrice: 81e5, inStock: true, sku: "TT-THRC01071" }
    ],
    recommendedFor: "X\u01B0\u1EDFng d\u1ECBch v\u1EE5 \xF4 t\xF4, trung t\xE2m b\u1EA3o d\u01B0\u1EE1ng, x\u01B0\u1EDFng l\u1EAFp m\xE1y"
  },
  {
    id: "cat-storage-03",
    slug: "tui-dung-do-nghe-va-ke-do-nghe-da-nang-stanley",
    sku: "ST-STST516126",
    name: "Th\xF9ng \u0110\u1EF1ng \u0110\u1ED3 Ngh\u1EC1, T\xFAi \u0110\u1EF1ng \u0110\u1ED3 Ngh\u1EC1 \u0110\u1EBF Nh\u1EF1a & K\u1EC7 \u0110\u1ED3 Ngh\u1EC1 Treo T\u01B0\u1EDDng \u0110a N\u0103ng",
    brand: "Stanley",
    categoryId: "dung-cu-cam-tay",
    subCategory: "Thi\u1EBFt b\u1ECB b\u1EA3o qu\u1EA3n \u0111\u1ED3 ngh\u1EC1",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 49e4,
    originalPrice: 59e4,
    rating: 4.8,
    reviewCount: 112,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Stanley",
    inStock: true,
    statusLabel: "V\u1EA3i 600D & Nh\u1EF1a ABS",
    featuredGroup: "do-nghe",
    showcaseTag: "H\u1ED9p \u0111\u1ED3 ngh\u1EC1",
    shortSummary: "Th\xF9ng \u0111\u1EF1ng \u0111\u1ED3 ngh\u1EC1 c\xF3 khay chia ng\u0103n, T\xFAi \u0111\u1EF1ng \u0111\u1ED3 ngh\u1EC1 nhi\u1EC1u ng\u0103n v\xE0 K\u1EC7 \u0111\u1ED3 ngh\u1EC1 treo t\u01B0\u1EDDng.",
    description: "T\xFAi \u0111\u1EF1ng \u0111\u1ED3 ngh\u1EC1 ch\u1ECBu t\u1EA3i cao ch\u1ED1ng \u0111\xE2m th\u1EE7ng k\u1EBFt h\u1EE3p Th\xF9ng \u0111\u1EF1ng \u0111\u1ED3 ngh\u1EC1 kh\xF3a th\xE9p v\xE0 K\u1EC7 \u0111\u1ED3 ngh\u1EC1 s\u1EAFp x\u1EBFp m\xE1y khoan ng\u0103n n\u1EAFp.",
    highlights: { powerOrVoltage: "V\u1EA3i 600D + Nh\u1EF1a ABS", performance: "18 ng\u0103n ch\u1EE9a", weight: "1.3 - 2.4 kg" },
    specs: [
      { label: "Ch\u1EE7ng lo\u1EA1i", value: "Th\xF9ng \u0110\u1EF1ng \u0110\u1ED3 Ngh\u1EC1, T\xFAi \u0110\u1EF1ng \u0110\u1ED3 Ngh\u1EC1, K\u1EC7 \u0110\u1ED3 Ngh\u1EC1" },
      { label: "\u1EE8ng d\u1EE5ng", value: "\u0110\u1EF1ng m\xE1y khoan, k\xECm, b\xFAa, tua v\xEDt \u0111i c\xF4ng tr\xECnh" }
    ],
    variants: [
      { id: "cat-storage-03-bag", label: "T\xFAi \u0110\u1EF1ng \u0110\u1ED3 Ngh\u1EC1 16 Inch \u0110\u1EBF Nh\u1EF1a", price: 49e4, originalPrice: 59e4, inStock: true, sku: "ST-BAG16" },
      { id: "cat-storage-03-box", label: "Th\xF9ng \u0110\u1EF1ng \u0110\u1ED3 Ngh\u1EC1 19 Inch Kh\xF3a Th\xE9p C\xF3 Khay Chia", price: 54e4, originalPrice: 65e4, inStock: true, sku: "ST-BOX19" },
      { id: "cat-storage-03-rack", label: "K\u1EC7 \u0110\u1ED3 Ngh\u1EC1 Treo T\u01B0\u1EDDng 4 M\xE1y Khoan + Ng\u0103n Tu\xFDp", price: 62e4, originalPrice: 75e4, inStock: true, sku: "ST-RACK4" }
    ],
    recommendedFor: "Th\u1EE3 \u0111i\u1EC7n n\u01B0\u1EDBc \u0111i c\xF4ng tr\xECnh, x\u01B0\u1EDFng gia \u0111\xECnh g\u1ECDn g\xE0ng"
  },
  // ================= 2. THIẾT BỊ ĐO KỸ THUẬT & THIẾT BỊ ĐO ĐIỆN =================
  {
    id: "cat-tech-01",
    slug: "may-do-do-am-go-tuong-be-tong-bosch-universalhumid",
    sku: "BS-HUMID-01",
    name: "M\xE1y \u0110o \u0110\u1ED9 \u1EA8m G\u1ED7 & V\u1EADt Li\u1EC7u X\xE2y D\u1EF1ng Bosch UniversalHumid",
    brand: "Bosch",
    categoryId: "thiet-bi-kiem-tra-do-luong",
    subCategory: "Thi\u1EBFt b\u1ECB \u0111o k\u1EF9 thu\u1EADt",
    powerSource: "pin",
    visualKind: "laser",
    price: 158e4,
    originalPrice: 185e4,
    rating: 4.8,
    reviewCount: 46,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Bosch",
    inStock: true,
    statusLabel: "\u0110o nhanh ch\xEDnh x\xE1c",
    featuredGroup: "do-nghe",
    showcaseTag: "\u0110o l\u01B0\u1EDDng & Thang",
    shortSummary: "Ki\u1EC3m tra \u0111\u1ED9 \u1EA9m g\u1ED7, t\u01B0\u1EDDng th\u1EA1ch cao, b\xEA t\xF4ng tr\u01B0\u1EDBc khi s\u01A1n ho\u1EB7c thi c\xF4ng n\u1ED9i th\u1EA5t.",
    description: "M\xE1y \u0111o \u0111\u1ED9 \u1EA9m \u0111i\u1EC7n t\u1EED m\xE0n h\xECnh LCD c\xF3 \u0111\xE8n LED b\xE1o m\u1EE9c \u1EA9m xanh/v\xE0ng/\u0111\u1ECF tr\u1EF1c quan.",
    highlights: { powerOrVoltage: "3 Pin AAA", performance: "D\u1EA3i \u0111o 7.1% - 74.7%", weight: "0.16 kg" },
    specs: [
      { label: "Nh\xF3m v\u1EADt li\u1EC7u", value: "G\u1ED7 m\u1EC1m, g\u1ED7 c\u1EE9ng, v\u1EEFa xi m\u0103ng" },
      { label: "\u0110\u1ED9 ch\xEDnh x\xE1c", value: "\xB1 1%" }
    ],
    variants: [
      { id: "cat-tech-01-v1", label: "M\xE1y \u0110o \u0110\u1ED9 \u1EA8m Bosch (K\xE8m Pin & T\xFAi)", price: 158e4, originalPrice: 185e4, inStock: true, sku: "BS-HUMID" }
    ],
    recommendedFor: "Th\u1EE3 m\u1ED9c, nghi\u1EC7m thu s\u01A1n t\u01B0\u1EDDng, ch\u1ED1ng th\u1EA5m c\xF4ng tr\xECnh"
  },
  {
    id: "cat-tech-02",
    slug: "thiet-bi-do-ro-ri-khi-gas-ky-thuat-so-total",
    sku: "TT-TETG01",
    name: "Thi\u1EBFt B\u1ECB D\xF2 R\xF2 R\u1EC9 Kh\xED Gas K\u1EF9 Thu\u1EADt S\u1ED1 Total TETG01 (C\u1EA3nh b\xE1o \xE2m & \u0111\xE8n)",
    brand: "Total",
    categoryId: "thiet-bi-kiem-tra-do-luong",
    subCategory: "Thi\u1EBFt b\u1ECB \u0111o k\u1EF9 thu\u1EADt",
    powerSource: "pin",
    visualKind: "laser",
    price: 69e4,
    originalPrice: 82e4,
    rating: 4.8,
    reviewCount: 52,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "C\u1EA3m bi\u1EBFn b\xE1n d\u1EABn nh\u1EA1y",
    featuredGroup: "do-nghe",
    showcaseTag: "\u0110o l\u01B0\u1EDDng & Thang",
    shortSummary: "Thi\u1EBFt b\u1ECB d\xF2 kh\xED gas, ph\xE1t hi\u1EC7n r\xF2 r\u1EC9 kh\xED ch\xE1y nhanh ch\xF3ng ch\u1EC9 trong 2 gi\xE2y.",
    description: "Ph\xE1t hi\u1EC7n kh\xED gas LPG, metan, propan \u1EDF \u0111\u01B0\u1EDDng \u1ED1ng b\u1EBFp c\xF4ng nghi\u1EC7p, h\u1EC7 th\u1ED1ng gas l\u1EA1nh v\xE0 nh\xE0 x\u01B0\u1EDFng.",
    highlights: { powerOrVoltage: "Pin AAA 1.5V", performance: "50 - 10.000 ppm", weight: "0.18 kg" },
    specs: [
      { label: "Lo\u1EA1i kh\xED ph\xE1t hi\u1EC7n", value: "Kh\xED Gas t\u1EF1 nhi\xEAn, LPG, Metan" },
      { label: "C\u1EA3nh b\xE1o", value: "C\xF2i h\xFA + \u0110\xE8n b\xE1o c\u01B0\u1EDDng \u0111\u1ED9 n\u1ED3ng \u0111\u1ED9 kh\xED" }
    ],
    variants: [
      { id: "cat-tech-02-v1", label: "Thi\u1EBFt B\u1ECB D\xF2 Kh\xED Gas C\u1EA7m Tay TETG01", price: 69e4, originalPrice: 82e4, inStock: true, sku: "TT-TETG01" }
    ],
    recommendedFor: "K\u1EF9 thu\u1EADt vi\xEAn \u0111\u01B0\u1EDDng \u1ED1ng gas, b\u1EBFp c\xF4ng nghi\u1EC7p, h\u1ED9 gia \u0111\xECnh"
  },
  {
    id: "cat-tech-03",
    slug: "bo-thiet-bi-do-am-thanh-anh-sang-luu-luong-gio-total",
    sku: "TT-ENV-PRO",
    name: "Thi\u1EBFt B\u1ECB \u0110o \xC2m Thanh, \u0110o \xC1nh S\xE1ng & \u0110o L\u01B0u L\u01B0\u1EE3ng Gi\xF3 K\u1EF9 Thu\u1EADt S\u1ED1 Total",
    brand: "Total",
    categoryId: "thiet-bi-kiem-tra-do-luong",
    subCategory: "Thi\u1EBFt b\u1ECB \u0111o k\u1EF9 thu\u1EADt",
    powerSource: "pin",
    visualKind: "laser",
    price: 75e4,
    originalPrice: 89e4,
    rating: 4.7,
    reviewCount: 38,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "\u0110o m\xF4i tr\u01B0\u1EDDng chu\u1EA9n",
    featuredGroup: "do-nghe",
    showcaseTag: "\u0110o l\u01B0\u1EDDng & Thang",
    shortSummary: "M\xE1y \u0111o \u0111\u1ED9 \u1ED3n dB, \u0111o c\u01B0\u1EDDng \u0111\u1ED9 \xE1nh s\xE1ng Lux v\xE0 \u0111o t\u1ED1c \u0111\u1ED9 l\u01B0u l\u01B0\u1EE3ng gi\xF3 HVAC.",
    description: "\u0110\xE1p \u1EE9ng \u0111\u1EA7y \u0111\u1EE7 nhu c\u1EA7u ki\u1EC3m tra th\xF4ng gi\xF3 HVAC, \u0111\u1ED9 s\xE1ng chi\u1EBFu s\xE1ng nh\xE0 x\u01B0\u1EDFng v\xE0 m\u1EE9c \u0111\u1ED9 \u1ED3n m\xE1y m\xF3c.",
    highlights: { powerOrVoltage: "Pin 9V / AAA", performance: "LCD c\xF3 \u0111\xE8n n\u1EC1n", weight: "0.22 kg" },
    specs: [
      { label: "Ch\u1EE9c n\u0103ng theo phi\xEAn b\u1EA3n", value: "\u0110o \xE2m thanh 30-130dB / \xC1nh s\xE1ng 200.000 Lux / L\u01B0u l\u01B0\u1EE3ng gi\xF3" },
      { label: "T\xEDnh n\u0103ng gi\u1EEF gi\xE1 tr\u1ECB", value: "Data Hold + Max/Min" }
    ],
    variants: [
      { id: "cat-tech-03-sound", label: "Thi\u1EBFt B\u1ECB \u0110o \xC2m Thanh (\u0110\u1ED9 \u1ED3n dB) Total TETSL01", price: 75e4, originalPrice: 89e4, inStock: true, sku: "TT-TETSL01" },
      { id: "cat-tech-03-light", label: "Thi\u1EBFt B\u1ECB \u0110o \xC1nh S\xE1ng (Lux Meter) Total TETL01", price: 72e4, originalPrice: 85e4, inStock: true, sku: "TT-TETL01" },
      { id: "cat-tech-03-wind", label: "Thi\u1EBFt B\u1ECB \u0110o L\u01B0u L\u01B0\u1EE3ng Gi\xF3 & T\u1ED1c \u0110\u1ED9 Gi\xF3 Total TETA01", price: 84e4, originalPrice: 98e4, inStock: true, sku: "TT-TETA01" }
    ],
    recommendedFor: "K\u1EF9 s\u01B0 HVAC, ki\u1EC3m \u0111\u1ECBnh m\xF4i tr\u01B0\u1EDDng nh\xE0 x\u01B0\u1EDFng, l\u1EAFp \u0111\xE8n c\xF4ng nghi\u1EC7p"
  },
  {
    id: "cat-elec-01",
    slug: "dong-ho-do-dien-van-nang-va-ampe-kim-so-total",
    sku: "TT-TMT46001",
    name: "\u0110\u1ED3ng H\u1ED3 \u0110o V\u1EA1n N\u0103ng S\u1ED1, Ampe K\xECm & M\xE1y Th\u1EED \u0110i\u1EC7n \xC1p Total Ch\xEDnh H\xE3ng",
    brand: "Total",
    categoryId: "thiet-bi-kiem-tra-do-luong",
    subCategory: "Thi\u1EBFt b\u1ECB \u0111o \u0111i\u1EC7n",
    powerSource: "pin",
    visualKind: "laser",
    price: 58e4,
    originalPrice: 69e4,
    rating: 4.9,
    reviewCount: 129,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "True-RMS CAT III 600V",
    featuredGroup: "do-nghe",
    showcaseTag: "\u0110o l\u01B0\u1EDDng & Thang",
    shortSummary: "\u0110\u1ED3ng h\u1ED3 \u0111o \u0111i\u1EC7n v\u1EA1n n\u0103ng, ampe k\xECm \u0111o d\xF2ng 600A v\xE0 m\xE1y th\u1EED \u0111i\u1EC7n \xE1p NCV an to\xE0n.",
    description: "B\u1ED9 thi\u1EBFt b\u1ECB \u0111o \u0111i\u1EC7n chuy\xEAn nghi\u1EC7p d\xF9ng ki\u1EC3m tra \xE1p AC/DC, d\xF2ng t\u1EA3i \u0111\u1ED9ng c\u01A1, th\xF4ng m\u1EA1ch v\xE0 t\u1EE5 \u0111i\u1EC7n.",
    highlights: { powerOrVoltage: "Pin AAA \xB7 CAT III 600V", performance: "True-RMS 6000 counts", weight: "0.28 kg" },
    specs: [
      { label: "\u0110\u1EA1i l\u01B0\u1EE3ng \u0111o", value: "\u0110i\u1EC7n \xE1p AC/DC, D\xF2ng \u0111i\u1EC7n, \u0110i\u1EC7n tr\u1EDF, T\u1EA7n s\u1ED1, Th\xF4ng m\u1EA1ch" },
      { label: "An to\xE0n", value: "Ch\u1ED1ng qu\xE1 t\u1EA3i CAT III 600V + NCV kh\xF4ng ti\u1EBFp x\xFAc" }
    ],
    variants: [
      { id: "cat-elec-01-dmm", label: "\u0110\u1ED3ng H\u1ED3 \u0110o V\u1EA1n N\u0103ng True-RMS Total TMT46001", price: 58e4, originalPrice: 69e4, inStock: true, sku: "TT-TMT46001" },
      { id: "cat-elec-01-clamp", label: "Ampe K\xECm \u0110o D\xF2ng AC/DC 600A Total TMT26002", price: 79e4, originalPrice: 92e4, inStock: true, sku: "TT-TMT26002" },
      { id: "cat-elec-01-tester", label: "M\xE1y Th\u1EED \u0110i\u1EC7n \xC1p & B\xFAt D\xF2 \u0110i\u1EC7n Kh\xF4ng Ti\u1EBFp X\xFAc", price: 29e4, originalPrice: 35e4, inStock: true, sku: "TT-THT2910" }
    ],
    recommendedFor: "Th\u1EE3 \u0111i\u1EC7n c\xF4ng nghi\u1EC7p, s\u1EEDa ch\u1EEFa \u0111i\u1EC7n l\u1EA1nh, b\u1EA3o tr\xEC t\u1EE7 \u0111i\u1EC7n"
  },
  {
    id: "cat-elec-02",
    slug: "may-do-dien-tro-cach-dien-va-do-dien-tro-dat-ky-thuat-so",
    sku: "TT-MEGGER-1000V",
    name: "M\xE1y \u0110o \u0110i\u1EC7n Tr\u1EDF C\xE1ch \u0110i\u1EC7n 1000V & Thi\u1EBFt B\u1ECB \u0110o \u0110i\u1EC7n Tr\u1EDF \u0110\u1EA5t K\u1EF9 Thu\u1EADt S\u1ED1",
    brand: "Total",
    categoryId: "thiet-bi-kiem-tra-do-luong",
    subCategory: "Thi\u1EBFt b\u1ECB \u0111o \u0111i\u1EC7n",
    powerSource: "pin",
    visualKind: "laser",
    price: 245e4,
    originalPrice: 285e4,
    rating: 4.8,
    reviewCount: 29,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "Ki\u1EC3m \u0111\u1ECBnh M&E chu\u1EA9n",
    featuredGroup: "do-nghe",
    showcaseTag: "\u0110o l\u01B0\u1EDDng & Thang",
    shortSummary: "\u0110o c\xE1ch \u0111i\u1EC7n motor, c\xE1p ng\u1EA7m 250V/500V/1000V v\xE0 \u0111o \u0111i\u1EC7n tr\u1EDF ti\u1EBFp \u0111\u1ECBa 3 c\u1EF1c.",
    description: "Thi\u1EBFt b\u1ECB \u0111o ki\u1EC3m chuy\xEAn s\xE2u cho \u0111\u1ED9i thi c\xF4ng \u0111i\u1EC7n nh\xE0 x\u01B0\u1EDFng, tr\u1EA1m bi\u1EBFn \xE1p v\xE0 h\u1EC7 th\u1ED1ng ch\u1ED1ng s\xE9t.",
    highlights: { powerOrVoltage: "Test \xE1p 250V-1000V", performance: "D\u1EA3i \u0111o \u0111\u1EBFn 2000 M\u03A9", weight: "0.68 kg" },
    specs: [
      { label: "Ch\u1EE9c n\u0103ng", value: "\u0110o \u0111i\u1EC7n tr\u1EDF c\xE1ch \u0111i\u1EC7n & \u0110o \u0111i\u1EC7n tr\u1EDF \u0111\u1EA5t ti\u1EBFp \u0111\u1ECBa" },
      { label: "Ph\u1EE5 ki\u1EC7n \u0111i k\xE8m", value: "B\u1ED9 d\xE2y \u0111o c\xE1 s\u1EA5u + c\u1ECDc ti\u1EBFp \u0111\u1ECBa + h\u1ED9p \u0111\u1EF1ng" }
    ],
    variants: [
      { id: "cat-elec-02-insul", label: "M\xE1y \u0110o \u0110i\u1EC7n Tr\u1EDF C\xE1ch \u0110i\u1EC7n (Megohm) 1000V", price: 245e4, originalPrice: 285e4, inStock: true, sku: "TT-INSUL1000" },
      { id: "cat-elec-02-earth", label: "M\xE1y \u0110o \u0110i\u1EC7n Tr\u1EDF \u0110\u1EA5t K\u1EF9 Thu\u1EADt S\u1ED1 3 C\u1EF1c", price: 329e4, originalPrice: 375e4, inStock: true, sku: "TT-EARTH3P" }
    ],
    recommendedFor: "K\u1EF9 s\u01B0 M&E, ki\u1EC3m \u0111\u1ECBnh an to\xE0n \u0111i\u1EC7n, thi c\xF4ng ti\u1EBFp \u0111\u1ECBa ch\u1ED1ng s\xE9t"
  },
  // ================= 3. THIẾT BỊ, DỤNG CỤ ĐO CƠ KHÍ & XÂY DỰNG =================
  {
    id: "cat-meas-01",
    slug: "thuoc-kep-dien-tu-panme-dong-ho-so-va-bo-duong-do-total",
    sku: "TT-TMT321501",
    name: "Th\u01B0\u1EDBc K\u1EB9p \u0110i\u1EC7n T\u1EED 150mm, Panme, \u0110\u1ED3ng H\u1ED3 So, \u0110o \u0110\u1ED9 D\xE0y, \u0110o L\u1ED7 & B\u1ED9 D\u01B0\u1EE1ng \u0110o",
    brand: "Total",
    categoryId: "thiet-bi-kiem-tra-do-luong",
    subCategory: "Th\u01B0\u1EDBc k\u1EB9p, Panme & \u0110\u1ED3ng h\u1ED3 so",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 54e4,
    originalPrice: 64e4,
    rating: 4.9,
    reviewCount: 86,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "Sai s\u1ED1 0.01 - 0.02mm",
    featuredGroup: "do-nghe",
    showcaseTag: "\u0110o l\u01B0\u1EDDng & Thang",
    shortSummary: "\u0110\u1EA7y \u0111\u1EE7 d\u1EE5ng c\u1EE5 \u0111o c\u01A1 kh\xED ch\xEDnh x\xE1c: Th\u01B0\u1EDBc K\u1EB9p, Th\u01B0\u1EDBc Panme, \u0110\u1ED3ng H\u1ED3 So, \u0110\u1ED3ng H\u1ED3 \u0110o \u0110\u1ED9 D\xE0y, \u0110\u1ED3ng H\u1ED3 \u0110o L\u1ED7, Th\u01B0\u1EDBc \u0110o \u0110\u1ED9 Cao, Th\u01B0\u1EDBc \u0110o \u0110\u1ED9 S\xE2u & B\u1ED9 D\u01B0\u1EE1ng \u0110o.",
    description: "Gia c\xF4ng b\u1EB1ng th\xE9p kh\xF4ng g\u1EC9 t\xF4i c\u1EE9ng ch\u1ED1ng m\xE0i m\xF2n, ph\u1EE5c v\u1EE5 ti\u1EC7n phay CNC v\xE0 ki\u1EC3m tra dung sai.",
    highlights: { powerOrVoltage: "Th\xE9p kh\xF4ng g\u1EC9 Cr-V", performance: "\u0110\u1ED9 chia 0.01 - 0.02mm", weight: "0.32 kg" },
    specs: [
      { label: "Ch\u1EBF \u0111\u1ED9 \u0111o", value: "Th\u01B0\u1EDBc K\u1EB9p, Th\u01B0\u1EDBc Panme, \u0110\u1ED3ng H\u1ED3 So, \u0110\u1ED3ng H\u1ED3 \u0110o \u0110\u1ED9 D\xE0y, \u0110\u1ED3ng H\u1ED3 \u0110o L\u1ED7, Th\u01B0\u1EDBc \u0110o \u0110\u1ED9 Cao, Th\u01B0\u1EDBc \u0110o \u0110\u1ED9 S\xE2u, B\u1ED9 D\u01B0\u1EE1ng \u0110o" },
      { label: "\u1EE8ng d\u1EE5ng", value: "C\u01A1 kh\xED ch\xEDnh x\xE1c, CNC, ki\u1EC3m tra khu\xF4n m\u1EABu" }
    ],
    variants: [
      { id: "cat-meas-01-caliper", label: "Th\u01B0\u1EDBc K\u1EB9p \u0110i\u1EC7n T\u1EED 150mm Total TMT321501", price: 54e4, originalPrice: 64e4, inStock: true, sku: "TT-TMT321501" },
      { id: "cat-meas-01-mic", label: "Th\u01B0\u1EDBc Panme 0-25mm + \u0110\u1ED3ng H\u1ED3 So, \u0110\u1ED3ng H\u1ED3 \u0110o L\u1ED7 & \u0110\u1ED3ng H\u1ED3 \u0110o \u0110\u1ED9 D\xE0y", price: 78e4, originalPrice: 92e4, inStock: true, sku: "TT-MIC-IND" },
      { id: "cat-meas-01-depth", label: "Th\u01B0\u1EDBc \u0110o \u0110\u1ED9 Cao, Th\u01B0\u1EDBc \u0110o \u0110\u1ED9 S\xE2u & B\u1ED9 D\u01B0\u1EE1ng \u0110o Ren/L\xE1", price: 69e4, originalPrice: 82e4, inStock: true, sku: "TT-GAUGE-SET" }
    ],
    recommendedFor: "Th\u1EE3 ti\u1EC7n CNC, gia c\xF4ng khu\xF4n m\u1EABu, ki\u1EC3m tra KCS c\u01A1 kh\xED"
  },
  {
    id: "cat-meas-02",
    slug: "thuoc-thuy-ni-vo-ke-vuong-thuoc-cuon-thuoc-lan-duong-stanley",
    sku: "ST-MEAS-PRO",
    name: "Th\u01B0\u1EDBc Th\u1EE7y Ni V\xF4 Thanh, Th\u01B0\u1EDBc Ke Vu\xF4ng, \u0110o G\xF3c, Th\u01B0\u1EDBc L\xE1, Th\u01B0\u1EDBc Cu\u1ED9n & Xe \u0110\u1EA9y \u0110o \u0110\u01B0\u1EDDng",
    brand: "Stanley",
    categoryId: "thiet-bi-kiem-tra-do-luong",
    subCategory: "Th\u01B0\u1EDBc \u0111o x\xE2y d\u1EF1ng & C\u01A1 kh\xED",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 26e4,
    originalPrice: 32e4,
    rating: 4.8,
    reviewCount: 118,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Stanley",
    inStock: true,
    statusLabel: "Chu\u1EA9n \u0111o c\xF4ng tr\xECnh",
    featuredGroup: "do-nghe",
    showcaseTag: "\u0110o l\u01B0\u1EDDng & Thang",
    shortSummary: "Th\u01B0\u1EDBc th\u1EE7y c\xF3 t\u1EEB t\xEDnh, th\u01B0\u1EDBc ke vu\xF4ng 300mm, th\u01B0\u1EDBc l\xE1, th\u01B0\u1EDBc \u0111o g\xF3c, th\u01B0\u1EDBc cu\u1ED9n 5m/8m v\xE0 xe \u0111\u1EA9y \u0111o \u0111\u01B0\u1EDDng.",
    description: "\u0110\u1EA7y \u0111\u1EE7 th\u01B0\u1EDBc \u0111o g\xF3c vu\xF4ng, ni v\xF4 thanh l\u1EA5y th\u0103ng b\u1EB1ng v\xE0 th\u01B0\u1EDBc l\u0103n \u0111\u01B0\u1EDDng b\xE1nh l\u1EDBn \u0111o kho\u1EA3ng c\xE1ch ngo\xE0i tr\u1EDDi.",
    highlights: { powerOrVoltage: "H\u1EE3p kim nh\xF4m & Th\xE9p", performance: "\u0110\u1ED9 chu\u1EA9n cao \xB7 Ch\u1ED1ng s\u1ED1c", weight: "0.45 kg" },
    specs: [
      { label: "Ch\u1EE7ng lo\u1EA1i", value: "Th\u01B0\u1EDBc th\u1EE7y, Ni v\xF4 thanh, Ke vu\xF4ng, \u0110o g\xF3c, Th\u01B0\u1EDBc l\xE1, Th\u01B0\u1EDBc cu\u1ED9n, Th\u01B0\u1EDBc l\u0103n \u0111\u01B0\u1EDDng" },
      { label: "B\u1EC1 m\u1EB7t", value: "Kh\u1EAFc v\u1EA1ch laser s\u1EAFc n\xE9t ch\u1ED1ng phai" }
    ],
    variants: [
      { id: "cat-meas-02-tape", label: "Th\u01B0\u1EDBc Cu\u1ED9n 5m + Th\u01B0\u1EDBc Th\u1EE7y Ni V\xF4 Thanh 60cm", price: 26e4, originalPrice: 32e4, inStock: true, sku: "ST-LEVEL-TAPE" },
      { id: "cat-meas-02-square", label: "Combo Th\u01B0\u1EDBc Ke Vu\xF4ng + Th\u01B0\u1EDBc \u0110o G\xF3c + Th\u01B0\u1EDBc L\xE1 50cm", price: 34e4, originalPrice: 41e4, inStock: true, sku: "ST-SQ-ANG" },
      { id: "cat-meas-02-wheel", label: "Th\u01B0\u1EDBc L\u0103n \u0110\u01B0\u1EDDng (Xe \u0110\u1EA9y \u0110o \u0110\u01B0\u1EDDng 9999.9m)", price: 79e4, originalPrice: 95e4, inStock: true, sku: "TT-TMTW101" }
    ],
    recommendedFor: "Th\u1EE3 x\xE2y d\u1EF1ng, th\u1EE3 m\u1ED9c, kh\u1EA3o s\xE1t \u0111\u1ECBa h\xECnh & c\xF4ng tr\xECnh giao th\xF4ng"
  },
  {
    id: "cat-meas-03",
    slug: "dong-ho-do-ap-suat-va-day-hoi-ap-luc-khi-nen-total",
    sku: "DK-GAUGE-HOSE",
    name: "\u0110\u1ED3ng H\u1ED3 \u0110o \xC1p Su\u1EA5t Kh\xED N\xE9n/N\u01B0\u1EDBc & Cu\u1ED9n D\xE2y H\u01A1i \xC1p L\u1EF1c Cao 15m",
    brand: "Dekton",
    categoryId: "dung-cu-khi-nen",
    subCategory: "\u0110\u1ED3ng h\u1ED3 \u0111o \xE1p su\u1EA5t & D\xE2y h\u01A1i",
    powerSource: "khinen",
    visualKind: "compressor",
    price: 38e4,
    originalPrice: 45e4,
    rating: 4.8,
    reviewCount: 64,
    warrantyMonths: 6,
    origin: "Ch\xEDnh h\xE3ng Dekton",
    inStock: true,
    statusLabel: "Ch\u1ECBu \xE1p 20 Bar",
    shortSummary: "\u0110\u1ED3ng h\u1ED3 \u0111o \xE1p su\u1EA5t m\u1EB7t d\u1EA7u ch\u1ED1ng rung 0-16 Bar v\xE0 d\xE2y h\u01A1i \xE1p l\u1EF1c b\u1ED1 v\u1EA3i ch\u1ECBu \xE1p cao.",
    description: "Ph\xF9 h\u1EE3p l\u1EAFp cho m\xE1y n\xE9n kh\xED, m\xE1y r\u1EEDa xe \xE1p l\u1EF1c v\xE0 h\u1EC7 th\u1ED1ng \u0111\u01B0\u1EDDng \u1ED1ng kh\xED nh\xE0 x\u01B0\u1EDFng.",
    highlights: { powerOrVoltage: 'Ren \u0111\u1ED3ng 1/4" - 3/8"', performance: "\xC1p su\u1EA5t max 20 Bar", weight: "1.1 kg" },
    specs: [
      { label: "Ph\u1EA1m vi \u0111o", value: "0 - 16 Bar / 230 PSI" },
      { label: "Chi\u1EC1u d\xE0i d\xE2y h\u01A1i", value: "15 m\xE9t k\xE8m kh\u1EDBp n\u1ED1i nhanh" }
    ],
    variants: [
      { id: "cat-meas-03-gauge", label: "\u0110\u1ED3ng H\u1ED3 \u0110o \xC1p Su\u1EA5t M\u1EB7t D\u1EA7u 0-16 Bar", price: 19e4, originalPrice: 24e4, inStock: true, sku: "DK-GAUGE16" },
      { id: "cat-meas-03-hose", label: "Cu\u1ED9n D\xE2y H\u01A1i \xC1p L\u1EF1c Cao 15m K\xE8m \u0110\u1EA7u N\u1ED1i", price: 38e4, originalPrice: 45e4, inStock: true, sku: "DK-HOSE15" }
    ],
    recommendedFor: "Ti\u1EC7m s\u1EEDa xe, gara \xF4 t\xF4, h\u1EC7 th\u1ED1ng kh\xED n\xE9n x\u01B0\u1EDFng g\u1ED7 & c\u01A1 kh\xED"
  },
  // ================= 4. ĐINH VÍT, ỐC VÍT, TẮC KÊ =================
  {
    id: "cat-fastener-01",
    slug: "combo-dinh-cong-nghiep-dinh-pallet-be-tong-rive-nhom",
    sku: "GPA-NAIL-PRO",
    name: "Combo \u0110inh C\xF4ng Nghi\u1EC7p, \u0110inh B\xEA T\xF4ng, \u0110inh \u0110\xF3ng G\u1ED7, Pallet & \u0110inh R\xFAt Rive Nh\xF4m",
    brand: "Total",
    categoryId: "dung-cu-cam-tay",
    subCategory: "\u0110inh v\xEDt, \u1ED0c v\xEDt & T\u1EAFc k\xEA",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 185e3,
    originalPrice: 23e4,
    rating: 4.8,
    reviewCount: 95,
    warrantyMonths: 6,
    origin: "Ti\xEAu chu\u1EA9n c\xF4ng nghi\u1EC7p",
    inStock: true,
    statusLabel: "Th\xE9p t\xF4i ch\u1ED1ng cong",
    featuredGroup: "do-nghe",
    shortSummary: "\u0110\u1EE7 lo\u1EA1i \u0110inh c\xF4ng nghi\u1EC7p (F/U/ST), \u0110inh \u0111\xF3ng pallet, \u0110inh \u0111\xF3ng g\u1ED7, \u0110inh b\xEA t\xF4ng v\xE0 \u0110inh r\xFAt Rive nh\xF4m.",
    description: "H\u1ED9p ph\xE2n lo\u1EA1i \u0111inh chuy\xEAn d\u1EE5ng cho s\xFAng b\u1EAFn \u0111inh kh\xED n\xE9n, thi c\xF4ng g\u1ED7 pallet, nh\xF4m k\xEDnh v\xE0 \u0111\xF3ng t\u01B0\u1EDDng b\xEA t\xF4ng.",
    highlights: { powerOrVoltage: "Th\xE9p carbon & Nh\xF4m", performance: "H\u1ED9p 500 - 1000 chi\u1EBFc", weight: "1.2 kg" },
    specs: [
      { label: "Ch\u1EE7ng lo\u1EA1i", value: "\u0110inh c\xF4ng nghi\u1EC7p, \u0110inh \u0111\xF3ng Pallet, \u0110inh r\xFAt Rive nh\xF4m, \u0110inh g\u1ED7, \u0110inh b\xEA t\xF4ng" },
      { label: "\u0110\u1ED9 c\u1EE9ng", value: "M\u1EA1 k\u1EBDm ch\u1ED1ng g\u1EC9 s\xE9t" }
    ],
    variants: [
      { id: "cat-fastener-01-ind", label: "H\u1ED9p \u0110inh C\xF4ng Nghi\u1EC7p & \u0110inh \u0110\xF3ng Pallet / G\u1ED7 (1000 c\xE2y)", price: 185e3, originalPrice: 23e4, inStock: true, sku: "GPA-NAIL-IND" },
      { id: "cat-fastener-01-conc", label: "H\u1ED9p \u0110inh \u0110\xF3ng B\xEA T\xF4ng & \u0110inh R\xFAt Rive Nh\xF4m (500 chi\u1EBFc)", price: 21e4, originalPrice: 26e4, inStock: true, sku: "GPA-NAIL-CONC" }
    ],
    recommendedFor: "Th\u1EE3 m\u1ED9c \u0111\xF3ng pallet, th\u1EE3 nh\xF4m k\xEDnh, thi c\xF4ng v\xE1ch & tr\u1EA7n"
  },
  {
    id: "cat-fastener-02",
    slug: "bo-vit-bat-ton-thach-cao-ban-go-tu-khoan-va-tac-ke-bu-long",
    sku: "GPA-SCREW-SET",
    name: "B\u1ED9 V\xEDt B\u1EAFt T\xF4n, V\xEDt Th\u1EA1ch Cao, V\xEDt G\u1ED7, T\u1EF1 Khoan, T\u1EAFc K\xEA & Bu L\xF4ng L\u1EE5c Gi\xE1c Ch\xECm",
    brand: "Total",
    categoryId: "dung-cu-cam-tay",
    subCategory: "\u0110inh v\xEDt, \u1ED0c v\xEDt & T\u1EAFc k\xEA",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 245e3,
    originalPrice: 295e3,
    rating: 4.9,
    reviewCount: 108,
    warrantyMonths: 6,
    origin: "Th\xE9p m\u1EA1 Cr\xF4m / Inox 304",
    inStock: true,
    statusLabel: "H\u1ED9p chia ng\u0103n ti\u1EC7n l\u1EE3i",
    featuredGroup: "do-nghe",
    shortSummary: "\u0110\u1EA7y \u0111\u1EE7 V\xEDt b\u1EAFt t\xF4n, V\xEDt th\u1EA1ch cao, V\xEDt b\u1EAFn g\u1ED7, V\xEDt t\u1EF1 khoan, T\u1EAFc k\xEA, V\xEDt v\u1EB7n t\u1EAFc k\xEA, \u1ED0c v\xEDt kh\xF4ng d\xF9ng t\u1EAFc k\xEA v\xE0 Bu l\xF4ng l\u1EE5c gi\xE1c ch\xECm.",
    description: "M\u0169i t\u1EF1 khoan s\u1EAFc b\xE9n \u0103n s\u1EAFt d\xE0y kh\xF4ng t\xF9 \u0111\u1EA7u, k\u1EBFt h\u1EE3p t\u1EAFc k\xEA nh\u1EF1a & t\u1EAFc k\xEA s\u1EAFt ch\u1ECBu t\u1EA3i cao.",
    highlights: { powerOrVoltage: "Th\xE9p 1022A & Inox", performance: "400 - 600 chi ti\u1EBFt", weight: "1.5 kg" },
    specs: [
      { label: "V\xEDt t\u1ED5ng h\u1EE3p", value: "V\xEDt b\u1EAFt t\xF4n, V\xEDt th\u1EA1ch cao, V\xEDt b\u1EAFn g\u1ED7, V\xEDt t\u1EF1 khoan, \u1ED0c v\xEDt kh\xF4ng d\xF9ng t\u1EAFc k\xEA" },
      { label: "Li\xEAn k\u1EBFt t\u1EA3i n\u1EB7ng", value: "T\u1EAFc k\xEA n\u1EDF, V\xEDt v\u1EB7n t\u1EAFc k\xEA, Bu l\xF4ng l\u1EE5c gi\xE1c ch\xECm M6-M12" }
    ],
    variants: [
      { id: "cat-fastener-02-screw", label: "H\u1ED9p 500 V\xEDt B\u1EAFt T\xF4n, Th\u1EA1ch Cao, B\u1EAFn G\u1ED7 & T\u1EF1 Khoan", price: 245e3, originalPrice: 295e3, inStock: true, sku: "GPA-SCREW-500" },
      { id: "cat-fastener-02-anchor", label: "H\u1ED9p 300 T\u1EAFc K\xEA, V\xEDt V\u1EB7n T\u1EAFc K\xEA, \u1ED0c V\xEDt & Bu L\xF4ng L\u1EE5c Gi\xE1c Ch\xECm", price: 29e4, originalPrice: 35e4, inStock: true, sku: "GPA-ANCHOR-300" }
    ],
    recommendedFor: "Th\u1EE3 l\u1EE3p m\xE1i t\xF4n, l\u1EAFp th\u1EA1ch cao, c\u01A1 kh\xED l\u1EAFp m\xE1y & s\u1EEDa ch\u1EEFa nh\xE0 c\u1EEDa"
  },
  // ================= 5. PHỤ KIỆN PHAY, KHOAN, MÀI, LƯỠI CẮT, TARO, BÀO, CẮT CỎ, CƯA XÍCH, BUGI =================
  {
    id: "cat-acc-01",
    slug: "bo-12-mui-phay-go-hop-kim-total-tac11121",
    sku: "TT-TAC11121",
    name: "B\u1ED9 12 M\u0169i Phay G\u1ED7 H\u1EE3p Kim C\u1ED1t 6.35mm / 12.7mm Total (Ph\u1EE5 ki\u1EC7n m\xE1y phay)",
    brand: "Total",
    categoryId: "dung-cu-cam-tay",
    subCategory: "Ph\u1EE5 ki\u1EC7n m\xE1y phay & M\xE1y b\xE0o",
    powerSource: "thucong",
    visualKind: "saw",
    price: 46e4,
    originalPrice: 54e4,
    rating: 4.8,
    reviewCount: 62,
    warrantyMonths: 6,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "H\u1ED9p g\u1ED7 b\u1EA3o qu\u1EA3n",
    featuredGroup: "do-nghe",
    shortSummary: "M\u0169i phay r\xE3nh th\u1EB3ng, bo tr\xF2n, soi ch\u1EC9, gh\xE9p m\u1ED9ng k\xE8m t\xF9y ch\u1ECDn c\u1EB7p l\u01B0\u1EE1i b\xE0o g\u1ED7 82mm.",
    description: "L\u01B0\u1EE1i h\u1EE3p kim Tungsten Carbide si\xEAu b\xE9n chuy\xEAn d\u1EE5ng cho m\xE1y phay g\u1ED7 c\u1EA7m tay v\xE0 m\xE1y phay CNC.",
    highlights: { powerOrVoltage: "C\u1ED1t 6.35mm / 12.7mm", performance: "12 bi\xEAn d\u1EA1ng phay", weight: "0.65 kg" },
    specs: [
      { label: "Ch\u1EA5t li\u1EC7u m\u0169i phay", value: "H\u1EE3p kim YG8 si\xEAu b\u1EC1n" },
      { label: "B\u1ED5 sung", value: "C\xF3 t\xF9y ch\u1ECDn C\u1EB7p L\u01B0\u1EE1i B\xE0o g\u1ED7 HSS 82mm" }
    ],
    variants: [
      { id: "cat-acc-01-router", label: "B\u1ED9 12 M\u0169i Phay G\u1ED7 C\u1ED1t 6.35mm Total", price: 46e4, originalPrice: 54e4, inStock: true, sku: "TT-TAC11121" },
      { id: "cat-acc-01-planer", label: "C\u1EB7p L\u01B0\u1EE1i B\xE0o G\u1ED7 H\u1EE3p Kim 82mm + 6 M\u0169i Phay C\u1ED1t 12.7mm", price: 59e4, originalPrice: 69e4, inStock: true, sku: "TT-PLANER-127" }
    ],
    recommendedFor: "Th\u1EE3 m\u1ED9c n\u1ED9i th\u1EA5t, \u0111i\xEAu kh\u1EAFc g\u1ED7, x\u01B0\u1EDFng CNC g\u1ED7"
  },
  {
    id: "cat-acc-02",
    slug: "bo-dau-chuyen-mui-duc-be-tong-va-mui-vit-chiu-luc-milwaukee",
    sku: "MW-SHOCK-ACC",
    name: "B\u1ED9 \u0110\u1EA7u Chuy\u1EC3n C\xE1c Lo\u1EA1i, M\u0169i Khoan, M\u0169i \u0110\u1EE5c B\xEA T\xF4ng & M\u0169i V\xEDt / \u0110\u1EA7u V\xEDt Ch\u1ECBu L\u1EF1c",
    brand: "Milwaukee",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Ph\u1EE5 ki\u1EC7n khoan",
    powerSource: "thucong",
    visualKind: "drill",
    price: 39e4,
    originalPrice: 48e4,
    rating: 4.9,
    reviewCount: 114,
    warrantyMonths: 6,
    origin: "Ch\xEDnh h\xE3ng Milwaukee",
    inStock: true,
    statusLabel: "Th\xE9p Shockwave ch\u1ED1ng g\xE3y",
    shortSummary: "Ph\u1EE5 Ki\u1EC7n M\xE1y Khoan: \u0110\u1EA7u chuy\u1EC3n m\xE1y si\u1EBFt bu l\xF4ng sang k\u1EB9p m\u0169i khoan, m\u0169i v\xEDt t\u1EEB t\xEDnh, m\u0169i khoan \u0111a n\u0103ng v\xE0 m\u0169i \u0111\u1EE5c b\xEA t\xF4ng SDS-Plus.",
    description: "Gia c\xF4ng r\xE8n nhi\u1EC7t ch\u1ECBu l\u1EF1c m\xF4-men xo\u1EAFn cao t\u1EEB m\xE1y v\u1EB7n v\xEDt v\xE0 m\xE1y khoan b\xFAa.",
    highlights: { powerOrVoltage: "Chu\xF4i l\u1EE5c gi\xE1c & SDS", performance: "Ch\u1ECBu l\u1EF1c 800 Nm", weight: "0.75 kg" },
    specs: [
      { label: "\u0110\u1EA7u chuy\u1EC3n c\xE1c lo\u1EA1i", value: '1/2" sang l\u1EE5c gi\xE1c 1/4", \u0111\u1EA7u k\u1EB9p 13mm, \u0111\u1EA7u g\xF3c 90 \u0111\u1ED9' },
      { label: "M\u0169i khoan & \u0111\u1EE5c", value: "M\u0169i khoan s\u1EAFt/t\u01B0\u1EDDng, M\u0169i \u0111\u1EE5c b\xEA t\xF4ng d\u1EB9t/nh\u1ECDn, M\u0169i v\xEDt/\u0111\u1EA7u v\xEDt PH2" }
    ],
    variants: [
      { id: "cat-acc-02-bits", label: "B\u1ED9 \u0110\u1EA7u Chuy\u1EC3n C\xE1c Lo\u1EA1i + 25 M\u0169i V\xEDt/\u0110\u1EA7u V\xEDt Shockwave", price: 39e4, originalPrice: 48e4, inStock: true, sku: "MW-BITS-25" },
      { id: "cat-acc-02-chisel", label: "B\u1ED9 5 M\u0169i Khoan & M\u0169i \u0110\u1EE5c B\xEA T\xF4ng SDS-Plus 14-17mm", price: 45e4, originalPrice: 54e4, inStock: true, sku: "MW-SDS-5" }
    ],
    recommendedFor: "Th\u1EE3 b\u1EAFn t\xF4n, th\u1EE3 l\u1EAFp \u0111\u1EB7t, th\u1EE3 \u0111\u1EE5c ph\xE1 t\u01B0\u1EDDng & b\xEA t\xF4ng"
  },
  {
    id: "cat-acc-03",
    slug: "bo-nham-xep-bat-danh-gi-chen-cuoc-va-luoi-cat-da-vat-lieu-makita",
    sku: "MT-DISC-PRO",
    name: "Nh\xE1m X\u1EBFp, B\xE1t \u0110\xE1nh G\u1EC9, Ch\xE9n C\u01B0\u1EDBc \u0110\xE1nh R\u1EC9 & B\u1ED9 L\u01B0\u1EE1i C\u1EAFt Nh\xF4m/G\u1ED7/\u0110\xE1/G\u1EA1ch/B\xEA T\xF4ng/H\u1EE3p Kim",
    brand: "Makita",
    categoryId: "dung-cu-dung-dien",
    subCategory: "Ph\u1EE5 ki\u1EC7n m\xE1y m\xE0i & L\u01B0\u1EE1i c\u1EAFt",
    powerSource: "thucong",
    visualKind: "grinder",
    price: 32e4,
    originalPrice: 39e4,
    rating: 4.9,
    reviewCount: 136,
    warrantyMonths: 6,
    origin: "Ch\xEDnh h\xE3ng Makita",
    inStock: true,
    statusLabel: "\u0110\u1EE7 lo\u1EA1i l\u01B0\u1EE1i c\u1EAFt 100-255mm",
    shortSummary: "Ph\u1EE5 ki\u1EC7n m\xE1y m\xE0i (\u0110\xE1 m\xE0i, \u0110\xE1 c\u1EAFt, Nh\xE1m x\u1EBFp, B\xE1t \u0111\xE1nh g\u1EC9, Ch\xE9n c\u01B0\u1EDBc \u0111\xE1nh r\u1EC9) c\xF9ng \u0111\u1EA7y \u0111\u1EE7 L\u01B0\u1EE1i C\u1EAFt Nh\xF4m, L\u01B0\u1EE1i C\u1EAFt \u0110\xE1 Hoa C\u01B0\u01A1ng, L\u01B0\u1EE1i C\u1EAFt H\u1EE3p Kim, L\u01B0\u1EE1i C\u1EAFt G\u1EA1ch, L\u01B0\u1EE1i C\u1EAFt B\xEA T\xF4ng, L\u01B0\u1EE1i C\u1EAFt \u0110\xE1, L\u01B0\u1EE1i C\u1EAFt G\u1ED7, L\u01B0\u1EE1i c\u1EAFt rung, L\u01B0\u1EE1i c\u01B0a l\u1ECDng, L\u01B0\u1EE1i C\u01B0a Ki\u1EBFm.",
    description: "\u0110\xE1p \u1EE9ng to\xE0n b\u1ED9 nhu c\u1EA7u m\xE0i \u0111\xE1nh r\u1EC9 s\xE9t v\xE0 c\u1EAFt g\u1EA1ch men, \u0111\xE1 hoa c\u01B0\u01A1ng, b\xEA t\xF4ng, g\u1ED7 v\xE0 h\u1EE3p kim nh\xF4m.",
    highlights: { powerOrVoltage: "C\u1ED1t 16mm / 20mm / 25.4mm", performance: "C\u1EAFt ng\u1ECDt \xEDt m\u1EBB c\u1EA1nh", weight: "0.9 kg" },
    specs: [
      { label: "Ph\u1EE5 ki\u1EC7n m\xE1y m\xE0i", value: "\u0110\xE1 m\xE0i, \u0110\xE1 c\u1EAFt, Nh\xE1m x\u1EBFp, B\xE1t \u0111\xE1nh g\u1EC9, Ch\xE9n c\u01B0\u1EDBc \u0111\xE1nh r\u1EC9" },
      { label: "L\u01B0\u1EE1i c\u1EAFt & c\u01B0a", value: "L\u01B0\u1EE1i C\u1EAFt Nh\xF4m, L\u01B0\u1EE1i C\u1EAFt \u0110\xE1 Hoa C\u01B0\u01A1ng, L\u01B0\u1EE1i c\u1EAFt rung, L\u01B0\u1EE1i C\u1EAFt H\u1EE3p Kim, L\u01B0\u1EE1i c\u01B0a l\u1ECDng, L\u01B0\u1EE1i C\u01B0a Ki\u1EBFm, L\u01B0\u1EE1i C\u1EAFt G\u1EA1ch, L\u01B0\u1EE1i C\u1EAFt B\xEA T\xF4ng, L\u01B0\u1EE1i C\u1EAFt \u0110\xE1, L\u01B0\u1EE1i C\u1EAFt G\u1ED7" }
    ],
    variants: [
      { id: "cat-acc-03-grind", label: "Combo 10 Nh\xE1m X\u1EBFp + \u0110\xE1 M\xE0i \u0110\xE1 C\u1EAFt + 3 B\xE1t \u0110\xE1nh G\u1EC9 / Ch\xE9n C\u01B0\u1EDBc \u0110\xE1nh R\u1EC9", price: 32e4, originalPrice: 39e4, inStock: true, sku: "MT-FLAP-CUP" },
      { id: "cat-acc-03-stone", label: "B\u1ED9 L\u01B0\u1EE1i C\u1EAFt \u0110\xE1 Hoa C\u01B0\u01A1ng, L\u01B0\u1EE1i C\u1EAFt G\u1EA1ch, L\u01B0\u1EE1i C\u1EAFt B\xEA T\xF4ng & L\u01B0\u1EE1i C\u1EAFt \u0110\xE1", price: 42e4, originalPrice: 49e4, inStock: true, sku: "MT-DIA-STONE" },
      { id: "cat-acc-03-metalwood", label: "B\u1ED9 L\u01B0\u1EE1i C\u1EAFt Nh\xF4m, L\u01B0\u1EE1i C\u1EAFt H\u1EE3p Kim, L\u01B0\u1EE1i C\u1EAFt G\u1ED7 & L\u01B0\u1EE1i C\u01B0a Ki\u1EBFm / L\u1ECDng / C\u1EAFt Rung", price: 54e4, originalPrice: 65e4, inStock: true, sku: "MT-SAW-ALL" }
    ],
    recommendedFor: "Th\u1EE3 \u1ED1p l\xE1t \u0111\xE1 hoa c\u01B0\u01A1ng, th\u1EE3 nh\xF4m k\xEDnh, c\u01A1 kh\xED h\xE0n c\u1EAFt"
  },
  {
    id: "cat-acc-04",
    slug: "bo-dung-cu-taro-ren-40-chi-tiet-va-mui-thao-oc-gay-total",
    sku: "TT-TACSD40",
    name: "B\u1ED9 D\u1EE5ng C\u1EE5 Taro Ren 40 Chi Ti\u1EBFt (M\u0169i Taro, Tay Quay Taro & M\u0169i Th\xE1o \u1ED0c G\xE3y)",
    brand: "Total",
    categoryId: "dung-cu-cam-tay",
    subCategory: "D\u1EE5ng c\u1EE5 taro ren",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 59e4,
    originalPrice: 69e4,
    rating: 4.8,
    reviewCount: 71,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "Th\xE9p gi\xF3 HSS M3-M12",
    featuredGroup: "do-nghe",
    shortSummary: "T\u1EA1o ren trong ngo\xE0i chu\u1EA9n x\xE1c t\u1EEB M3 \u0111\u1EBFn M12 k\xE8m b\u1ED9 m\u0169i th\xE1o \u1ED1c g\xE3y ren ng\u01B0\u1EE3c.",
    description: "H\u1ED9p th\xE9p \u0111\u1EA7y \u0111\u1EE7 m\u0169i taro, b\xE0n ren, tay quay taro ch\u1EEF T v\xE0 d\u01B0\u1EE1ng \u0111o b\u01B0\u1EDBc ren.",
    highlights: { powerOrVoltage: "Th\xE9p h\u1EE3p kim & HSS", performance: "Ren M3 - M12", weight: "1.6 kg" },
    specs: [
      { label: "Th\xE0nh ph\u1EA7n", value: "M\u0169i taro, B\xE0n ren, Tay quay taro, D\u01B0\u1EE1ng \u0111o ren, M\u0169i th\xE1o \u1ED1c g\xE3y" },
      { label: "\u1EE8ng d\u1EE5ng", value: "S\u1EEDa ren l\u1ED1c m\xE1y, gia c\xF4ng khung th\xE9p c\u01A1 kh\xED" }
    ],
    variants: [
      { id: "cat-acc-04-40pc", label: "B\u1ED9 Taro Ren 40 M\xF3n + M\u0169i Th\xE1o \u1ED0c G\xE3y", price: 59e4, originalPrice: 69e4, inStock: true, sku: "TT-TACSD40" }
    ],
    recommendedFor: "Th\u1EE3 s\u1EEDa xe m\xE1y, gara \xF4 t\xF4, x\u01B0\u1EDFng gia c\xF4ng c\u01A1 kh\xED"
  },
  {
    id: "cat-acc-05",
    slug: "bo-phu-kien-may-cat-co-may-cua-xich-bugi-va-day-rut-nhua",
    sku: "HK-GARDEN-ACC",
    name: "Ph\u1EE5 Ki\u1EC7n M\xE1y C\u1EAFt C\u1ECF, M\xE1y C\u01B0a X\xEDch (Lam, X\xEDch, Nh\xF4ng, Nh\u1EDBt), Bugi & D\xE2y R\xFAt Nh\u1EF1a",
    brand: "Hukan",
    categoryId: "dung-cu-cam-tay",
    subCategory: "Ph\u1EE5 ki\u1EC7n c\u1EAFt c\u1ECF, C\u01B0a x\xEDch & Bugi",
    powerSource: "thucong",
    visualKind: "garden",
    price: 29e4,
    originalPrice: 36e4,
    rating: 4.8,
    reviewCount: 83,
    warrantyMonths: 6,
    origin: "Ch\xEDnh h\xE3ng Hukan & NGK",
    inStock: true,
    statusLabel: "\u0110\u1EE7 ph\u1EE5 t\xF9ng thay th\u1EBF",
    featuredGroup: "dung-cu-lam-vuon",
    shortSummary: "L\u01B0\u1EE1i c\u1EAFt c\u1ECF, \u0111\u1EA7u c\u01B0\u1EDBc & c\u01B0\u1EDBc c\u1EAFt c\u1ECF, bugi \u0111\u1ED9ng c\u01A1, lam c\u01B0a x\xEDch, x\xEDch m\xE1y c\u01B0a, nh\xF4ng \u0111\u1ED3ng ti\u1EC1n, nh\u1EDBt c\u01B0a x\xEDch & d\xE2y r\xFAt nh\u1EF1a.",
    description: "Cung c\u1EA5p tr\u1ECDn b\u1ED9 ph\u1EE5 t\xF9ng b\u1EA3o d\u01B0\u1EE1ng m\xE1y c\u1EAFt c\u1ECF, m\xE1y c\u01B0a x\xEDch v\xE0 m\xE1y ph\xE1t \u0111i\u1EC7n ch\u1EA1y x\u0103ng.",
    highlights: { powerOrVoltage: "Th\xE9p SK5 & Nylon", performance: "T\u01B0\u01A1ng th\xEDch \u0111a d\xF2ng m\xE1y", weight: "0.85 kg" },
    specs: [
      { label: "Ph\u1EE5 ki\u1EC7n m\xE1y c\u1EAFt c\u1ECF", value: "L\u01B0\u1EE1i c\u1EAFt c\u1ECF, \u0110\u1EA7u c\u01B0\u1EDBc c\u1EAFt c\u1ECF, C\u01B0\u1EDBc c\u1EAFt c\u1ECF, Ph\u1EE5 t\xF9ng m\xE1y c\u1EAFt c\u1ECF, Bugi" },
      { label: "Ph\u1EE5 ki\u1EC7n m\xE1y c\u01B0a x\xEDch", value: "Ph\u1EE5 t\xF9ng m\xE1y c\u01B0a x\xEDch, Lam c\u01B0a x\xEDch, X\xEDch m\xE1y c\u01B0a, Nh\xF4ng \u0111\u1ED3ng ti\u1EC1n, Nh\u1EDBt c\u01B0a x\xEDch, D\xE2y r\xFAt nh\u1EF1a" }
    ],
    variants: [
      { id: "cat-acc-05-grass", label: "Combo L\u01B0\u1EE1i C\u1EAFt C\u1ECF + \u0110\u1EA7u C\u01B0\u1EDBc + Cu\u1ED9n C\u01B0\u1EDBc + Bugi", price: 29e4, originalPrice: 36e4, inStock: true, sku: "HK-GRASS-SET" },
      { id: "cat-acc-05-chain", label: "Combo Lam C\u01B0a X\xEDch + X\xEDch + Nh\xF4ng \u0110\u1ED3ng Ti\u1EC1n + Nh\u1EDBt C\u01B0a X\xEDch + D\xE2y R\xFAt Nh\u1EF1a", price: 38e4, originalPrice: 46e4, inStock: true, sku: "HK-CHAIN-SET" }
    ],
    recommendedFor: "Ch\u0103m s\xF3c v\u01B0\u1EDDn c\xE2y, n\xF4ng nghi\u1EC7p, th\u1EE3 t\u1EC9a c\xE0nh l\xE2m nghi\u1EC7p"
  },
  // ================= 6. DỤNG CỤ CẮT, BỘ DỤNG CỤ, CƠ KHÍ, CẦM TAY & TỔNG HỢP =================
  {
    id: "cat-hand-01",
    slug: "bo-dung-cu-cat-keo-cat-canh-keo-ton-cua-sat-go-dao-roc-giay-cat-ong",
    sku: "TT-CUT-PRO",
    name: "D\u1EE5ng C\u1EE5 C\u1EAFt: K\xE9o C\u1EAFt C\xE0nh, K\xE9o C\u1EAFt T\xF4n, C\u01B0a S\u1EAFt/G\u1ED7/C\xE0nh, Dao R\u1ECDc Gi\u1EA5y & Dao C\u1EAFt \u1ED0ng",
    brand: "Total",
    categoryId: "dung-cu-cam-tay",
    subCategory: "D\u1EE5ng c\u1EE5 c\u1EAFt c\u1EA7m tay",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 34e4,
    originalPrice: 41e4,
    rating: 4.9,
    reviewCount: 92,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "Th\xE9p SK5 si\xEAu b\xE9n",
    featuredGroup: "do-nghe",
    shortSummary: "\u0110\u1EA7y \u0111\u1EE7 K\xE9o c\u1EAFt c\xE0nh, K\xE9o c\u1EAFt t\xF4n, K\xE9o c\u1EAFt c\xE1c lo\u1EA1i, C\u01B0a c\u1EAFt c\xE0nh, C\u01B0a s\u1EAFt, C\u01B0a g\u1ED7, L\u01B0\u1EE1i c\u01B0a s\u1EAFt, Dao r\u1ECDc gi\u1EA5y & c\xE1p, L\u01B0\u1EE1i dao r\u1ECDc gi\u1EA5y, Dao c\u1EAFt \u1ED1ng.",
    description: "L\u01B0\u1EE1i th\xE9p Nh\u1EADt SK5/Cr-Mo s\u1EAFc b\xE9n ch\u1ED1ng g\u1EC9 s\xE9t, tay c\u1EA7m b\u1ECDc cao su \xEAm \xE1i ch\u1ED1ng tr\u01B0\u1EE3t.",
    highlights: { powerOrVoltage: "Th\xE9p SK5 & Cr-Mo", performance: "C\u1EAFt nh\u1EB9 tay \xEDt t\u1ED1n l\u1EF1c", weight: "0.75 kg" },
    specs: [
      { label: "K\xE9o & Dao", value: "K\xE9o c\u1EAFt c\xE0nh, K\xE9o c\u1EAFt t\xF4n, K\xE9o c\u1EAFt c\xE1c lo\u1EA1i, Dao r\u1ECDc gi\u1EA5y & c\xE1p, L\u01B0\u1EE1i dao r\u1ECDc gi\u1EA5y, Dao c\u1EAFt \u1ED1ng" },
      { label: "C\u01B0a c\u1EA7m tay", value: "C\u01B0a s\u1EAFt + L\u01B0\u1EE1i c\u01B0a s\u1EAFt, C\u01B0a g\u1ED7, C\u01B0a c\u1EAFt c\xE0nh" }
    ],
    variants: [
      { id: "cat-hand-01-garden", label: "Combo K\xE9o C\u1EAFt C\xE0nh + C\u01B0a C\u1EAFt C\xE0nh + K\xE9o C\u1EAFt T\xF4n/C\xE1c Lo\u1EA1i", price: 34e4, originalPrice: 41e4, inStock: true, sku: "TT-SHEAR-SET" },
      { id: "cat-hand-01-pipe", label: "Combo C\u01B0a S\u1EAFt & 10 L\u01B0\u1EE1i C\u01B0a + C\u01B0a G\u1ED7 + Dao C\u1EAFt \u1ED0ng + Dao & L\u01B0\u1EE1i R\u1ECDc Gi\u1EA5y C\xE1p", price: 395e3, originalPrice: 47e4, inStock: true, sku: "TT-CUT-FULL" }
    ],
    recommendedFor: "Th\u1EE3 \u0111i\u1EC7n n\u01B0\u1EDBc, l\xE0m v\u01B0\u1EDDn, th\u1EE3 t\xF4n tr\u1EA7n, thi c\xF4ng c\xF4ng tr\xECnh"
  },
  {
    id: "cat-hand-02",
    slug: "bo-dung-cu-da-nang-sua-chua-co-khi-dien-tua-vit-khoan-total",
    sku: "TT-THKTHP1102",
    name: "B\u1ED9 D\u1EE5ng C\u1EE5 \u0110a N\u0103ng, Ngh\u1EC1 C\u01A1 Kh\xED, D\u1EE5ng C\u1EE5 \u0110i\u1EC7n, S\u1EEDa Ch\u1EEFa, Tua V\xEDt & B\u1ED9 Khoan Total",
    brand: "Total",
    categoryId: "dung-cu-cam-tay",
    subCategory: "B\u1ED9 d\u1EE5ng c\u1EE5 s\u1EEDa ch\u1EEFa",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 129e4,
    originalPrice: 155e4,
    rating: 4.9,
    reviewCount: 147,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "Vali \u0111\xFAc g\u1ECDn g\xE0ng",
    featuredGroup: "do-nghe",
    showcaseTag: "B\u1ED9 tu\xFDp c\u1EDD l\xEA",
    shortSummary: "Vali \u0111\u1EA7y \u0111\u1EE7 B\u1ED9 d\u1EE5ng c\u1EE5 \u0111a n\u0103ng, B\u1ED9 d\u1EE5ng c\u1EE5 ngh\u1EC1 c\u01A1 kh\xED, B\u1ED9 d\u1EE5ng c\u1EE5 \u0111i\u1EC7n, B\u1ED9 d\u1EE5ng c\u1EE5 s\u1EEDa ch\u1EEFa, B\u1ED9 d\u1EE5ng c\u1EE5 tua v\xEDt v\xE0 B\u1ED9 d\u1EE5ng c\u1EE5 khoan.",
    description: "M\u1ED7i d\u1EE5ng c\u1EE5 \u0111\u01B0\u1EE3c b\u1ED1 tr\xED v\xE0o t\u1EEBng khay \u0111\u1ECBnh h\xECnh ch\u1ED1ng th\u1EA5t l\u1EA1c, ti\u1EC7n mang theo s\u1EEDa ch\u1EEFa m\u1ECDi n\u01A1i.",
    highlights: { powerOrVoltage: "Th\xE9p Cr-V nguy\xEAn kh\u1ED1i", performance: "45 - 110 chi ti\u1EBFt", weight: "4.2 kg" },
    specs: [
      { label: "Ch\u1EE7ng lo\u1EA1i", value: "B\u1ED9 D\u1EE5ng C\u1EE5 \u0110a N\u0103ng, B\u1ED9 D\u1EE5ng C\u1EE5 Ngh\u1EC1 C\u01A1 Kh\xED, B\u1ED9 D\u1EE5ng C\u1EE5 \u0110i\u1EC7n, B\u1ED9 D\u1EE5ng C\u1EE5 S\u1EEDa Ch\u1EEFa, B\u1ED9 D\u1EE5ng C\u1EE5 Tua V\xEDt, B\u1ED9 D\u1EE5ng C\u1EE5 Khoan" },
      { label: "V\u1ECF \u0111\u1EF1ng", value: "Vali nh\u1EF1a ABS ch\u1ECBu va \u0111\u1EADp" }
    ],
    variants: [
      { id: "cat-hand-02-multi", label: "B\u1ED9 D\u1EE5ng C\u1EE5 \u0110a N\u0103ng & S\u1EEDa Ch\u1EEFa Gia \u0110\xECnh 45 M\xF3n + B\u1ED9 D\u1EE5ng C\u1EE5 Tua V\xEDt", price: 89e4, originalPrice: 108e4, inStock: true, sku: "TT-KIT-45" },
      { id: "cat-hand-02-mech", label: "B\u1ED9 D\u1EE5ng C\u1EE5 Ngh\u1EC1 C\u01A1 Kh\xED, B\u1ED9 D\u1EE5ng C\u1EE5 \u0110i\u1EC7n & B\u1ED9 D\u1EE5ng C\u1EE5 Khoan 102 M\xF3n", price: 169e4, originalPrice: 199e4, inStock: true, sku: "TT-KIT-102" }
    ],
    recommendedFor: "Gia \u0111\xECnh, th\u1EE3 \u0111i\u1EC7n, th\u1EE3 c\u01A1 kh\xED b\u1EA3o tr\xEC l\u01B0u \u0111\u1ED9ng"
  },
  {
    id: "cat-hand-03",
    slug: "bo-dung-cu-co-khi-can-siet-luc-giac-co-le-mo-let-ong-dieu-tuyp-total",
    sku: "TT-MECH-PRO",
    name: "D\u1EE5ng C\u1EE5 C\u01A1 Kh\xED: C\u1EA7n Si\u1EBFt, C\u1EA7n N\u1ED1i/K\xE9o, \u1ED0ng \u0110i\u1EBFu, Tu\xFDp, L\u1EE5c Gi\xE1c, C\u1EDD L\xEA & M\u1ECF L\u1EBFt",
    brand: "Total",
    categoryId: "dung-cu-cam-tay",
    subCategory: "D\u1EE5ng c\u1EE5 c\u01A1 kh\xED",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 49e4,
    originalPrice: 58e4,
    rating: 4.8,
    reviewCount: 88,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "Th\xE9p Cr-V r\xE8n ngu\u1ED9i",
    featuredGroup: "do-nghe",
    showcaseTag: "B\u1ED9 tu\xFDp c\u1EDD l\xEA",
    shortSummary: "\u0110\u1EE7 m\xF3n c\u01A1 kh\xED: C\u1EA7n si\u1EBFt t\u1EF1 \u0111\u1ED9ng, C\u1EA7n n\u1ED1i, C\u1EA7n k\xE9o, \u1ED0ng \u0111i\u1EBFu, Tu\xFDp, L\u1EE5c gi\xE1c, C\u1EDD l\xEA v\xE0 M\u1ECF l\u1EBFt r\u0103ng nhuy\u1EC5n.",
    description: "Ch\u1EA5t li\u1EC7u th\xE9p Chrome Vanadium s\xE1ng b\xF3ng ch\u1ED1ng g\u1EC9, ch\u1ECBu m\xF4-men v\u1EB7n cao kh\xF4ng t\xF2e \u0111\u1EA7u \u1ED1c.",
    highlights: { powerOrVoltage: "Cr-V chu\u1EA9n DIN", performance: "C\u1EE1 6mm - 32mm", weight: "2.4 kg" },
    specs: [
      { label: "\u0110\u1EA7u v\u1EB7n & tay c\u1EA7m", value: 'C\u1EA7n si\u1EBFt 72 r\u0103ng, C\u1EA7n n\u1ED1i, C\u1EA7n k\xE9o ch\u1EEF L/T, \u1ED0ng \u0111i\u1EBFu, \u0110\u1EA7u Tu\xFDp 1/2"' },
      { label: "Ch\xECa v\u1EB7n", value: "L\u1EE5c gi\xE1c bi 9 c\xE2y, C\u1EDD l\xEA v\xF2ng mi\u1EC7ng, M\u1ECF l\u1EBFt r\u0103ng nhuy\u1EC5n" }
    ],
    variants: [
      { id: "cat-hand-03-ratchet", label: "B\u1ED9 C\u1EA7n Si\u1EBFt, C\u1EA7n N\u1ED1i, C\u1EA7n K\xE9o & 12 \u0110\u1EA7u Tu\xFDp + \u1ED0ng \u0110i\u1EBFu", price: 54e4, originalPrice: 64e4, inStock: true, sku: "TT-RATCHET-15" },
      { id: "cat-hand-03-wrench", label: "B\u1ED9 C\u1EDD L\xEA 12 M\xF3n + M\u1ECF L\u1EBFt 10 Inch + L\u1EE5c Gi\xE1c Bi 9 C\xE2y", price: 49e4, originalPrice: 58e4, inStock: true, sku: "TT-WRENCH-SET" }
    ],
    recommendedFor: "Gara s\u1EEDa ch\u1EEFa xe m\xE1y, \xF4 t\xF4, x\u01B0\u1EDFng c\u01A1 kh\xED l\u1EAFp m\xE1y"
  },
  {
    id: "cat-hand-04",
    slug: "e-to-ban-nguoi-de-co-khi-va-bo-dung-cu-cao-3-chau-total",
    sku: "TT-VISE-PULLER",
    name: "\xCA T\xF4 B\xE0n Ngu\u1ED9i, \u0110e C\u01A1 Kh\xED Gang C\u01B0\u1EDDng L\u1EF1c & D\u1EE5ng C\u1EE5 C\u1EA3o V\xF2ng Bi 3 Ch\u1EA5u",
    brand: "Total",
    categoryId: "dung-cu-cam-tay",
    subCategory: "D\u1EE5ng c\u1EE5 c\u01A1 kh\xED",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 89e4,
    originalPrice: 105e4,
    rating: 4.8,
    reviewCount: 54,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "Gang c\u1EA7u ch\u1ECBu va \u0111\u1EADp",
    featuredGroup: "do-nghe",
    shortSummary: "\xCA t\xF4 k\u1EB9p xoay 360 \u0111\u1ED9 h\xE0m th\xE9p r\xE8n, \u0110e c\u01A1 kh\xED 15-25kg v\xE0 D\u1EE5ng c\u1EE5 c\u1EA3o 3 ch\u1EA5u th\xE1o b\u1EA1c \u0111\u1EA1n.",
    description: "B\u1ED9 thi\u1EBFt b\u1ECB ngu\u1ED9i kh\xF4ng th\u1EC3 thi\u1EBFu tr\xEAn b\xE0n th\u1EE3 c\u01A1 kh\xED \u0111\u1EC3 k\u1EB9p ch\u1EB7t chi ti\u1EBFt gia c\xF4ng v\xE0 c\u1EA3o v\xF2ng bi.",
    highlights: { powerOrVoltage: "Gang c\u1EA7u + Th\xE9p r\xE8n", performance: "Ng\xE0m 125mm / C\u1EA3o 150mm", weight: "8.5 kg" },
    specs: [
      { label: "Ch\u1EE7ng lo\u1EA1i", value: "\xCA T\xF4 b\xE0n ngu\u1ED9i, \u0110e c\u01A1 kh\xED, D\u1EE5ng c\u1EE5 c\u1EA3o 3 ch\u1EA5u" },
      { label: "\u0110\u1EBF xoay", value: "\u0110\u1EBF \xEA t\xF4 xoay 360 \u0111\u1ED9 c\xF3 kh\xF3a c\u1ED1 \u0111\u1ECBnh" }
    ],
    variants: [
      { id: "cat-hand-04-vise", label: "\xCA T\xF4 B\xE0n Ngu\u1ED9i H\xE0m 125mm Xoay 360\xB0 Total THT6156", price: 115e4, originalPrice: 135e4, inStock: true, sku: "TT-THT6156" },
      { id: "cat-hand-04-puller", label: "B\u1ED9 D\u1EE5ng C\u1EE5 C\u1EA3o 3 Ch\u1EA5u 150mm Th\xE9p Cr-V", price: 42e4, originalPrice: 495e3, inStock: true, sku: "TT-PULLER150" },
      { id: "cat-hand-04-anvil", label: "\u0110e C\u01A1 Kh\xED Gang C\u01B0\u1EDDng L\u1EF1c 15kg", price: 145e4, originalPrice: 169e4, inStock: true, sku: "TT-ANVIL15" }
    ],
    recommendedFor: "X\u01B0\u1EDFng ngu\u1ED9i c\u01A1 kh\xED, ti\u1EC7m s\u1EEDa xe, gia c\xF4ng r\xE8n c\u1EAFt s\u1EAFt"
  },
  {
    id: "cat-hand-05",
    slug: "bo-bua-kim-tua-vit-xa-beng-dua-but-thu-dien-va-ban-cat-gach-total",
    sku: "TT-HAND-ALL",
    name: "D\u1EE5ng C\u1EE5 C\u1EA7m Tay: B\xFAa, K\xECm, Tua V\xEDt, X\xE0 Beng, D\u0169a, B\xFAt Th\u1EED \u0110i\u1EC7n, Bay & B\xE0n C\u1EAFt G\u1EA1ch",
    brand: "Total",
    categoryId: "dung-cu-cam-tay",
    subCategory: "D\u1EE5ng c\u1EE5 c\u1EA7m tay t\u1ED5ng h\u1EE3p",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 38e4,
    originalPrice: 45e4,
    rating: 4.8,
    reviewCount: 119,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "\u0110\u1EE7 \u0111\u1ED3 ngh\u1EC1 th\u1EE3",
    featuredGroup: "do-nghe",
    showcaseTag: "K\xECm & Tua v\xEDt",
    shortSummary: "B\xFAa c\u1EA7m tay, K\xECm, Tua v\xEDt, X\xE0 beng, D\u1EE5ng c\u1EE5 d\u0169a, B\xFAt th\u1EED \u0111i\u1EC7n/d\xF2 \u0111i\u1EC7n, B\xECnh ch\xE2m nh\u1EDBt, B\u01A1m h\u01A1i c\u1EA7m tay, Bay x\xE2y d\u1EF1ng, C\xE2y s\u1EE7i s\u01A1n, Ch\u1ED5i qu\xE9t s\u01A1n, B\xE0o g\u1ED7 & B\xE0n c\u1EAFt g\u1EA1ch.",
    description: "T\u1ED5ng h\u1EE3p c\xE1c d\u1EE5ng c\u1EE5 c\u1EA7m tay thi\u1EBFt y\u1EBFu cho th\u1EE3 h\u1ED3, th\u1EE3 s\u01A1n, th\u1EE3 \u0111i\u1EC7n v\xE0 th\u1EE3 m\u1ED9c truy\u1EC1n th\u1ED1ng.",
    highlights: { powerOrVoltage: "Th\xE9p r\xE8n Cr-V", performance: "Tay c\u1EA7m ch\u1ED1ng tr\u01B0\u1EE3t", weight: "1.8 kg" },
    specs: [
      { label: "C\u1EA7m tay c\u01A1 b\u1EA3n", value: "B\xFAa c\u1EA7m tay, K\xECm, Tua v\xEDt, X\xE0 beng, D\u1EE5ng c\u1EE5 d\u0169a, B\xFAt th\u1EED \u0111i\u1EC7n, B\xFAt d\xF2 \u0111i\u1EC7n" },
      { label: "S\u01A1n, H\u1ED3 & M\u1ED9c", value: "Bay x\xE2y d\u1EF1ng, C\xE2y s\u1EE7i s\u01A1n, Ch\u1ED5i qu\xE9t s\u01A1n, B\xE0o g\u1ED7, B\xE0n c\u1EAFt g\u1EA1ch, B\xECnh ch\xE2m nh\u1EDBt, B\u01A1m h\u01A1i c\u1EA7m tay" }
    ],
    variants: [
      { id: "cat-hand-05-core", label: "Combo B\xFAa + K\xECm + Tua V\xEDt + B\xFAt Th\u1EED/D\xF2 \u0110i\u1EC7n + X\xE0 Beng + D\u0169a", price: 49e4, originalPrice: 58e4, inStock: true, sku: "TT-CORE-HAND" },
      { id: "cat-hand-05-build", label: "Combo Bay X\xE2y D\u1EF1ng + C\xE2y S\u1EE7i S\u01A1n + Ch\u1ED5i S\u01A1n + B\xE0o G\u1ED7 + B\xECnh Ch\xE2m Nh\u1EDBt + B\u01A1m H\u01A1i", price: 38e4, originalPrice: 45e4, inStock: true, sku: "TT-BUILD-HAND" },
      { id: "cat-hand-05-tile", label: "B\xE0n C\u1EAFt G\u1EA1ch \u0110\u1EA9y Tay 800mm C\xF3 \u0110\xE8n Laser Total THT578004", price: 215e4, originalPrice: 249e4, inStock: true, sku: "TT-TILE800" }
    ],
    recommendedFor: "Th\u1EE3 x\xE2y \u1ED1p l\xE1t, th\u1EE3 s\u01A1n n\u01B0\u1EDBc, th\u1EE3 m\u1ED9c & gia \u0111\xECnh s\u1EEDa ch\u1EEFa"
  },
  {
    id: "cat-hand-06",
    slug: "sung-ban-keo-silicon-dien-co-pin-keo-nen-hit-kinh-dot-lo-o-khoa",
    sku: "DK-GLUE-LOCK",
    name: "S\xFAng B\u1EAFn Keo (Silicon \u0110i\u1EC7n/C\u01A1/Pin & Keo N\u1EBFn), H\xEDt K\xEDnh, \u0110\u1ED9t L\u1ED7, \u0110\u1EE5c, \u0110\xF3ng S\u1ED1 & \u1ED4 Kh\xF3a",
    brand: "Dekton",
    categoryId: "dung-cu-cam-tay",
    subCategory: "D\u1EE5ng c\u1EE5 t\u1ED5ng h\u1EE3p & S\xFAng b\u1EAFn keo",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 28e4,
    originalPrice: 34e4,
    rating: 4.8,
    reviewCount: 77,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Dekton & Total",
    inStock: true,
    statusLabel: "\u0110\u1EE7 ph\u1EE5 ki\u1EC7n b\xE1n ch\u1EA1y",
    featuredGroup: "do-nghe",
    shortSummary: "S\xFAng b\u1EAFn keo Silicon (\u0111i\u1EC7n, b\u1EB1ng c\u01A1, d\xF9ng pin), S\xFAng b\u1EAFn keo n\u1EBFn, D\u1EE5ng c\u1EE5 h\xEDt k\xEDnh, D\u1EE5ng c\u1EE5 k\u1EBFt d\xEDnh, D\u1EE5ng c\u1EE5 \u0111\u1EE5c, B\u1ED9 \u0111\xF3ng s\u1ED1/\u0111\xF3ng ch\u1EEF, \u0110\u1ED9t l\u1ED7 & M\u0169i \u0111\u1ED9t, \u1ED4 kh\xF3a.",
    description: "\u0110a d\u1EA1ng d\u1EE5ng c\u1EE5 t\u1ED5ng h\u1EE3p thi c\xF4ng nh\xF4m k\xEDnh, \u0111\xF3ng d\u1EA5u s\u1EAFt th\xE9p, \u0111\u1ED9t l\u1ED7 th\u1EE7y l\u1EF1c v\xE0 b\u1EA3o v\u1EC7 t\xE0i s\u1EA3n.",
    highlights: { powerOrVoltage: "Pin 21V / \u0110i\u1EC7n 220V / C\u01A1", performance: "L\u1EF1c \u0111\u1EA9y keo \u0111\u1EC1u m\u1ECBn", weight: "1.1 kg" },
    specs: [
      { label: "S\xFAng b\u1EAFn keo & K\u1EBFt d\xEDnh", value: "S\xFAng B\u1EAFn Keo Silicon \u0110i\u1EC7n, S\xFAng B\u1EAFn Keo Silicon B\u1EB1ng C\u01A1, S\xFAng B\u1EAFn Keo Silicon D\xF9ng Pin, S\xFAng B\u1EAFn Keo N\u1EBFn, D\u1EE5ng C\u1EE5 K\u1EBFt D\xEDnh" },
      { label: "T\u1ED5ng h\u1EE3p kh\xE1c", value: "D\u1EE5ng C\u1EE5 H\xEDt K\xEDnh 3 Ch\u1EA5u, D\u1EE5ng C\u1EE5 \u0110\u1EE5c, B\u1ED9 \u0111\xF3ng s\u1ED1, \u0111\xF3ng ch\u1EEF, \u0110\u1ED9t L\u1ED7, M\u0169i \u0110\u1ED9t, \u1ED4 Kh\xF3a" }
    ],
    variants: [
      { id: "cat-hand-06-glue-mech", label: "Combo S\xFAng B\u1EAFn Keo Silicon B\u1EB1ng C\u01A1 + S\xFAng B\u1EAFn Keo N\u1EBFn + D\u1EE5ng C\u1EE5 H\xEDt K\xEDnh", price: 28e4, originalPrice: 34e4, inStock: true, sku: "TT-GLUE-SUCTION" },
      { id: "cat-hand-06-glue-bat", label: "S\xFAng B\u1EAFn Keo Silicon D\xF9ng Pin 21V / S\xFAng B\u1EAFn Keo Silicon \u0110i\u1EC7n Dekton", price: 118e4, originalPrice: 139e4, inStock: true, sku: "DK-CAULK-21V" },
      { id: "cat-hand-06-punch", label: "B\u1ED9 \u0110\u1ED9t L\u1ED7 + M\u0169i \u0110\u1ED9t + D\u1EE5ng C\u1EE5 \u0110\u1EE5c + B\u1ED9 \u0111\xF3ng s\u1ED1, \u0111\xF3ng ch\u1EEF + \u1ED4 Kh\xF3a Ch\u1ED1ng C\u1EAFt", price: 65e4, originalPrice: 78e4, inStock: true, sku: "TT-PUNCH-LOCK" }
    ],
    recommendedFor: "Th\u1EE3 nh\xF4m k\xEDnh, th\u1EE3 qu\u1EA3ng c\xE1o, c\u01A1 kh\xED d\u1EA5u ch\xECm, gia \u0111\xECnh"
  },
  // ================= 7. MOTOR ĐIỆN & MÁY DÙNG ĐIỆN CÔNG NGHIỆP =================
  {
    id: "cat-motor-01",
    slug: "motor-dien-1-pha-3-pha-vo-gang-day-dong-100-tu-1-5kw-den-5hp",
    sku: "GPA-MOTOR-2230",
    name: "Motor \u0110i\u1EC7n 1 Pha & Motor \u0110i\u1EC7n 3 Pha L\xF5i \u0110\u1ED3ng 100% (1.5KW\u20133KW / 2HP\u20135HP)",
    brand: "Total",
    categoryId: "dung-cu-dung-dien",
    subCategory: "Motor \u0111i\u1EC7n 1 pha & 3 pha",
    powerSource: "dien",
    visualKind: "generator",
    price: 265e4,
    originalPrice: 305e4,
    rating: 4.9,
    reviewCount: 58,
    warrantyMonths: 12,
    origin: "L\xF5i \u0111\u1ED3ng 100% \xB7 B\u1EA3o h\xE0nh 12 th\xE1ng",
    inStock: true,
    statusLabel: "\u0110\u1EE7 c\xF4ng su\u1EA5t 1.5KW - 5HP",
    shortSummary: "M\xF4 t\u01A1 \u0111i\u1EC7n 1 pha 220V v\xE0 Motor \u0111i\u1EC7n 3 pha 380V \u0111\u1EA7y \u0111\u1EE7 m\u1EE9c 1.5KW, 2.2KW, 3KW (2HP, 2.5HP, 3HP, 4HP, 5HP).",
    description: "Qu\u1EA5n d\xE2y \u0111\u1ED3ng ch\u1ECBu nhi\u1EC7t c\u1EA5p F, v\xF2ng bi SKF \xEAm \xE1i, ch\u1EA1y \u1ED5n \u0111\u1ECBnh cho m\xE1y n\xE9n kh\xED, m\xE1y b\u01A1m n\u01B0\u1EDBc v\xE0 b\u0103ng t\u1EA3i x\u01B0\u1EDFng.",
    highlights: { powerOrVoltage: "1 Pha 220V / 3 Pha 380V", performance: "1.5KW - 3KW \xB7 2HP - 5HP", weight: "18 - 32 kg" },
    specs: [
      { label: "T\u1ED1c \u0111\u1ED9 v\xF2ng quay", value: "1450 v\xF2ng/ph\xFAt (4 c\u1EF1c) ho\u1EB7c 2900 v\xF2ng/ph\xFAt (2 c\u1EF1c)" },
      { label: "C\xE1c m\u1EE9c c\xF4ng su\u1EA5t", value: "Motor \u0110i\u1EC7n 1.5KW, Motor \u0110i\u1EC7n 2.2 KW, Motor \u0110i\u1EC7n 3KW, Motor \u0110i\u1EC7n 2 HP, 2.5HP, 3HP, 4HP, 5HP" }
    ],
    variants: [
      { id: "cat-motor-01-15kw", label: "M\xF4 T\u01A1 \u0110i\u1EC7n 1 Pha \xB7 Motor \u0110i\u1EC7n 1.5KW (Motor \u0110i\u1EC7n 2 HP) L\xF5i \u0110\u1ED3ng", price: 265e4, originalPrice: 305e4, inStock: true, sku: "MT-1P-15KW" },
      { id: "cat-motor-01-22kw", label: "Motor \u0110i\u1EC7n 1 Pha / 3 Pha \xB7 Motor \u0110i\u1EC7n 2.2 KW (2.5HP - 3HP)", price: 325e4, originalPrice: 369e4, inStock: true, sku: "MT-3P-22KW" },
      { id: "cat-motor-01-5hp", label: "Motor \u0110i\u1EC7n 3 Pha \xB7 Motor \u0110i\u1EC7n 3KW (4HP - 5HP) C\xF4ng Nghi\u1EC7p", price: 429e4, originalPrice: 485e4, inStock: true, sku: "MT-3P-5HP" }
    ],
    recommendedFor: "Ch\u1EBF m\xE1y n\xE9n kh\xED, m\xE1y b\u01A1m t\u01B0\u1EDBi, m\xE1y xay x\xE1t, d\xE2y chuy\u1EC1n x\u01B0\u1EDFng s\u1EA3n xu\u1EA5t"
  },
  {
    id: "cat-elec-tool-01",
    slug: "may-phun-son-tron-son-thoi-bui-thoi-hoi-nong-quat-cong-nghiep",
    sku: "DK-PAINT-BLOWER",
    name: "M\xE1y Phun S\u01A1n D\xF9ng \u0110i\u1EC7n, M\xE1y Tr\u1ED9n S\u01A1n, Th\u1ED5i B\u1EE5i, Th\u1ED5i H\u01A1i N\xF3ng & Qu\u1EA1t C\xF4ng Nghi\u1EC7p",
    brand: "Dekton",
    categoryId: "dung-cu-dung-dien",
    subCategory: "M\xE1y phun s\u01A1n, Th\u1ED5i h\u01A1i & Qu\u1EA1t",
    powerSource: "dien",
    visualKind: "compressor",
    price: 79e4,
    originalPrice: 95e4,
    rating: 4.8,
    reviewCount: 84,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Dekton & Total",
    inStock: true,
    statusLabel: "C\xF4ng su\u1EA5t l\u1EDBn 220V",
    shortSummary: "M\xE1y phun s\u01A1n d\xF9ng \u0111i\u1EC7n 650W, M\xE1y tr\u1ED9n s\u01A1n 1400W, M\xE1y th\u1ED5i b\u1EE5i, M\xE1y th\u1ED5i h\u01A1i n\xF3ng 2000W v\xE0 Qu\u1EA1t c\xF4ng nghi\u1EC7p.",
    description: "\u0110\xE1p \u1EE9ng ho\xE0n ch\u1EC9nh cho \u0111\u1ED9i thi c\xF4ng s\u01A1n n\u01B0\u1EDBc, d\xE1n decal nhi\u1EC7t, v\u1EC7 sinh t\u1EE7 \u0111i\u1EC7n v\xE0 l\xE0m m\xE1t nh\xE0 x\u01B0\u1EDFng.",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 600W-2000W", performance: "Ho\u1EA1t \u0111\u1ED9ng li\xEAn t\u1EE5c", weight: "2.1 kg" },
    specs: [
      { label: "Ch\u1EE9c n\u0103ng", value: "Phun s\u01A1n m\u1ECBn / Khu\u1EA5y tr\u1ED9n s\u01A1n b\u1ED9t tr\xE9t / Th\u1ED5i b\u1EE5i / Th\u1ED5i h\u01A1i n\xF3ng / Qu\u1EA1t m\xE1t" },
      { label: "An to\xE0n \u0111i\u1EC7n", value: "C\xE1ch \u0111i\u1EC7n k\xE9p, d\xE2y ngu\u1ED3n ch\u1ECBu t\u1EA3i d\xE0y" }
    ],
    variants: [
      { id: "cat-elec-tool-01-spray", label: "M\xE1y Phun S\u01A1n D\xF9ng \u0110i\u1EC7n 650W B\xECnh 800ml", price: 79e4, originalPrice: 95e4, inStock: true, sku: "DK-SPRAY650" },
      { id: "cat-elec-tool-01-mix", label: "M\xE1y Tr\u1ED9n S\u01A1n & Khu\u1EA5y V\u1EEFa 1400W", price: 119e4, originalPrice: 139e4, inStock: true, sku: "TT-MIX1400" },
      { id: "cat-elec-tool-01-heat", label: "Combo M\xE1y Th\u1ED5i B\u1EE5i 600W + M\xE1y Th\u1ED5i H\u01A1i N\xF3ng 2000W", price: 85e4, originalPrice: 99e4, inStock: true, sku: "TT-BLOW-HEAT" },
      { id: "cat-elec-tool-01-fan", label: "Qu\u1EA1t C\xF4ng Nghi\u1EC7p \u0110\u1EE9ng S\u1EA3i C\xE1nh 650mm Si\xEAu M\xE1t", price: 149e4, originalPrice: 175e4, inStock: true, sku: "GPA-FAN650" }
    ],
    recommendedFor: "Th\u1EE3 s\u01A1n n\u01B0\u1EDBc, x\u01B0\u1EDFng m\u1ED9c phun PU, gara d\xE1n phim c\xE1ch nhi\u1EC7t & nh\xE0 x\u01B0\u1EDFng"
  },
  {
    id: "cat-elec-tool-02",
    slug: "may-khoan-ban-khoan-tu-rut-loi-be-tong-khoan-goc-sat-go-tuong-da-bo-khoan",
    sku: "DCK-DRILL-IND",
    name: "M\xE1y Khoan B\xE0n, Khoan T\u1EEB, R\xFAt L\xF5i B\xEA T\xF4ng, Khoan G\xF3c, S\u1EAFt, G\u1ED7, T\u01B0\u1EDDng, \u0110\xE1 & \u0110\u1EE5c B\xEA T\xF4ng C\xF4ng Nghi\u1EC7p",
    brand: "DCK",
    categoryId: "dung-cu-dung-dien",
    subCategory: "M\xE1y khoan chuy\xEAn d\u1EE5ng",
    powerSource: "dien",
    visualKind: "drill",
    price: 195e4,
    originalPrice: 229e4,
    rating: 4.9,
    reviewCount: 67,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng DCK & Makita",
    inStock: true,
    statusLabel: "\u0110\u1EE7 d\xF2ng khoan & \u0111\u1EE5c chuy\xEAn bi\u1EC7t",
    shortSummary: "M\xE1y Khoan R\xFAt L\xF5i B\xEA T\xF4ng, M\xE1y Khoan B\xE0n, M\xE1y Khoan T\u1EEB, M\xE1y Khoan G\xF3c, M\xE1y Khoan S\u1EAFt, M\xE1y Khoan G\u1ED7, M\xE1y Khoan T\u01B0\u1EDDng, M\xE1y Khoan \u0110\xE1, B\u1ED9 M\xE1y Khoan & M\xE1y \u0110\u1EE5c B\xEA T\xF4ng C\xF4ng Nghi\u1EC7p.",
    description: "Gi\u1EA3i quy\u1EBFt t\u1EEB khoan l\u1ED7 d\u1EA7m th\xE9p I b\u1EB1ng \u0111\u1EBF t\u1EEB \u0111\u1EBFn khoan r\xFAt l\xF5i \u1ED1ng \u0111i\u1EC1u h\xF2a v\xE0 \u0111\u1EE5c ph\xE1 b\xEA t\xF4ng c\xF4ng nghi\u1EC7p.",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 750W-2200W", performance: "\u0110\u1ED9 \u0111\u1ED3ng t\xE2m c\u1EF1c cao", weight: "4.5 - 14 kg" },
    specs: [
      { label: "D\xF2ng m\xE1y b\xE0n & c\xF4ng nghi\u1EC7p", value: "M\xE1y Khoan B\xE0n 16mm, M\xE1y Khoan T\u1EEB 35mm, M\xE1y Khoan R\xFAt L\xF5i B\xEA T\xF4ng 180mm, M\xE1y \u0110\u1EE5c B\xEA T\xF4ng C\xF4ng Nghi\u1EC7p" },
      { label: "D\xF2ng c\u1EA7m tay", value: "M\xE1y Khoan S\u1EAFt, M\xE1y Khoan T\u01B0\u1EDDng, M\xE1y Khoan G\u1ED7, M\xE1y Khoan \u0110\xE1, M\xE1y Khoan G\xF3c, B\u1ED9 M\xE1y Khoan" }
    ],
    variants: [
      { id: "cat-elec-tool-02-core", label: "M\xE1y Khoan R\xFAt L\xF5i B\xEA T\xF4ng 2200W + M\xE1y Khoan T\u01B0\u1EDDng / M\xE1y Khoan \u0110\xE1 / M\xE1y \u0110\u1EE5c B\xEA T\xF4ng C\xF4ng Nghi\u1EC7p", price: 295e4, originalPrice: 345e4, inStock: true, sku: "DCK-CORE180" },
      { id: "cat-elec-tool-02-bench", label: "M\xE1y Khoan B\xE0n 550W & B\u1ED9 M\xE1y Khoan S\u1EAFt / M\xE1y Khoan G\u1ED7 / M\xE1y Khoan G\xF3c", price: 249e4, originalPrice: 289e4, inStock: true, sku: "TT-BENCH16" },
      { id: "cat-elec-tool-02-mag", label: "M\xE1y Khoan T\u1EEB \u0110\u1EBF Nam Ch\xE2m C\xF4ng Nghi\u1EC7p 1300W", price: 685e4, originalPrice: 76e5, inStock: true, sku: "DCK-MAG35" }
    ],
    recommendedFor: "Th\u1EE3 k\u1EBFt c\u1EA5u th\xE9p, \u0111i\u1EC1u h\xF2a khoan r\xFAt l\xF5i, \u0111\u1EE5c ph\xE1 b\xEA t\xF4ng & x\u01B0\u1EDFng gia c\xF4ng c\u01A1 kh\xED"
  },
  {
    id: "cat-elec-tool-03",
    slug: "may-van-bu-long-va-may-van-vit-dung-dien-makita",
    sku: "MT-TW0350",
    name: "M\xE1y V\u1EB7n Bu L\xF4ng D\xF9ng \u0110i\u1EC7n & M\xE1y V\u1EB7n V\xEDt D\xF9ng \u0110i\u1EC7n (D\u1EE5ng C\u1EE5 \u0110i\u1EC7n \u0110a N\u0103ng)",
    brand: "Makita",
    categoryId: "dung-cu-dung-dien",
    subCategory: "M\xE1y v\u1EB7n bu l\xF4ng & V\xEDt \u0111i\u1EC7n",
    powerSource: "dien",
    visualKind: "impact-wrench",
    price: 168e4,
    originalPrice: 195e4,
    rating: 4.8,
    reviewCount: 49,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Makita & DCK",
    inStock: true,
    statusLabel: "C\u1EAFm \u0111i\u1EC7n ch\u1EA1y kh\u1ECFe li\xEAn t\u1EE5c",
    shortSummary: "M\xE1y v\u1EB7n bu l\xF4ng d\xF9ng \u0111i\u1EC7n l\u1EF1c si\u1EBFt 450Nm, M\xE1y v\u1EB7n v\xEDt th\u1EA1ch cao d\xF9ng \u0111i\u1EC7n v\xE0 D\u1EE5ng c\u1EE5 \u0111i\u1EC7n \u0111a n\u0103ng c\u1EAFt rung.",
    description: "Kh\xF4ng lo h\u1EBFt pin khi thi c\xF4ng li\xEAn t\u1EE5c c\u1EA3 ng\xE0y t\u1EA1i x\u01B0\u1EDFng khung th\xE9p ti\u1EC1n ch\u1EBF ho\u1EB7c b\u1EAFn tr\u1EA7n th\u1EA1ch cao.",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 620W-1050W", performance: "L\u1EF1c si\u1EBFt \u0111\u1EBFn 450 Nm", weight: "2.1 kg" },
    specs: [
      { label: "Ch\u1EE7ng lo\u1EA1i", value: "M\xE1y v\u1EB7n bu l\xF4ng d\xF9ng \u0111i\u1EC7n, M\xE1y v\u1EB7n v\xEDt d\xF9ng \u0111i\u1EC7n, D\u1EE5ng c\u1EE5 \u0111i\u1EC7n \u0111a n\u0103ng" },
      { label: "\u0110\u1EA3o chi\u1EC1u", value: "C\xF4ng t\u1EAFc b\u1EADp b\xEAnh \u0111\u1EA3o chi\u1EC1u nhanh" }
    ],
    variants: [
      { id: "cat-elec-tool-03-iw", label: "M\xE1y V\u1EB7n Bu L\xF4ng D\xF9ng \u0110i\u1EC7n 1050W (450 Nm)", price: 168e4, originalPrice: 195e4, inStock: true, sku: "DCK-P1B-FF-22" },
      { id: "cat-elec-tool-03-screw", label: "M\xE1y V\u1EB7n V\xEDt D\xF9ng \u0110i\u1EC7n 570W + D\u1EE5ng C\u1EE5 \u0110i\u1EC7n \u0110a N\u0103ng 300W", price: 145e4, originalPrice: 169e4, inStock: true, sku: "MT-FS4000" }
    ],
    recommendedFor: "Th\u1EE3 b\u1EAFn v\xE1ch th\u1EA1ch cao, th\u1EE3 l\u1EAFp k\u1EBFt c\u1EA5u th\xE9p, s\u1EEDa xe l\u01B0u \u0111\u1ED9ng"
  },
  {
    id: "cat-elec-tool-04",
    slug: "may-cat-ranh-tuong-cat-nhom-cat-go-cat-gach-da-be-tong-rung-ton",
    sku: "DCK-CUT-PRO",
    name: "M\xE1y C\u1EAFt R\xE3nh T\u01B0\u1EDDng, C\u1EAFt Nh\xF4m, C\u1EAFt G\u1ED7, C\u1EAFt G\u1EA1ch/\u0110\xE1/B\xEA T\xF4ng, C\u1EAFt \u0110a N\u0103ng, Rung & C\u1EAFt T\xF4n",
    brand: "DCK",
    categoryId: "dung-cu-dung-dien",
    subCategory: "M\xE1y c\u1EAFt chuy\xEAn d\u1EE5ng",
    powerSource: "dien",
    visualKind: "chop-saw",
    price: 129e4,
    originalPrice: 152e4,
    rating: 4.8,
    reviewCount: 103,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng DCK & Makita",
    inStock: true,
    statusLabel: "\u0110\u1EE7 m\u1ECDi lo\u1EA1i m\xE1y c\u1EAFt 220V",
    shortSummary: "M\xE1y c\u1EAFt r\xE3nh t\u01B0\u1EDDng 2-5 l\u01B0\u1EE1i, M\xE1y c\u1EAFt nh\xF4m g\xF3c 255mm, C\u1EAFt g\u1EA1ch/\u0111\xE1/b\xEA t\xF4ng, C\u1EAFt g\u1ED7, C\u1EAFt b\xE0n, C\u1EAFt t\xF4n, C\u1EAFt rung & C\u1EAFt \u0111a n\u0103ng.",
    description: "\u0110\u1ED9ng c\u01A1 d\xE2y \u0111\u1ED3ng t\u1EA3i l\u1EDBn cho t\u1EEBng nh\xF3m v\u1EADt li\u1EC7u chuy\xEAn bi\u1EC7t: t\u01B0\u1EDDng g\u1EA1ch \u0111i \u1ED1ng \u0111i\u1EC7n, nh\xF4m k\xEDnh, \u0111\xE1 hoa c\u01B0\u01A1ng v\xE0 t\xF4n l\u1EE3p.",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 1400W-2400W", performance: "\u0110\u0129a 110mm - 355mm", weight: "3.2 - 12 kg" },
    specs: [
      { label: "C\u1EAFt x\xE2y d\u1EF1ng", value: "M\xE1y c\u1EAFt r\xE3nh t\u01B0\u1EDDng, M\xE1y c\u1EAFt g\u1EA1ch, M\xE1y c\u1EAFt \u0111\xE1, M\xE1y c\u1EAFt b\xEA t\xF4ng" },
      { label: "C\u1EAFt x\u01B0\u1EDFng & kim lo\u1EA1i", value: "M\xE1y c\u1EAFt nh\xF4m, M\xE1y c\u1EAFt g\xF3c, M\xE1y c\u1EAFt b\xE0n, M\xE1y c\u1EAFt g\u1ED7, M\xE1y c\u1EAFt s\u1EAFt, M\xE1y c\u1EAFt t\xF4n, M\xE1y c\u1EAFt \u0111a n\u0103ng, M\xE1y c\u1EAFt rung" }
    ],
    variants: [
      { id: "cat-elec-tool-04-tile", label: "M\xE1y C\u1EAFt G\u1EA1ch, M\xE1y C\u1EAFt \u0110\xE1 & M\xE1y C\u1EAFt B\xEA T\xF4ng 1400W \u0110\u0129a 110-125mm", price: 129e4, originalPrice: 152e4, inStock: true, sku: "DCK-KZE04-110" },
      { id: "cat-elec-tool-04-wall", label: "M\xE1y C\u1EAFt R\xE3nh T\u01B0\u1EDDng \u0110i \u1ED0ng \u0110i\u1EC7n N\u01B0\u1EDBc 2700W (K\xE8m B\u01A1m N\u01B0\u1EDBc)", price: 245e4, originalPrice: 285e4, inStock: true, sku: "DK-CR135" },
      { id: "cat-elec-tool-04-alu", label: "M\xE1y C\u1EAFt Nh\xF4m G\xF3c 255mm + M\xE1y C\u1EAFt T\xF4n / M\xE1y C\u1EAFt \u0110a N\u0103ng / M\xE1y C\u1EAFt Rung", price: 315e4, originalPrice: 365e4, inStock: true, sku: "DCK-KX255" }
    ],
    recommendedFor: "Th\u1EE3 \u0111i\u1EC7n n\u01B0\u1EDBc \xE2m t\u01B0\u1EDDng, th\u1EE3 \u1ED1p l\xE1t \u0111\xE1, x\u01B0\u1EDFng nh\xF4m k\xEDnh & c\u01A1 kh\xED"
  },
  {
    id: "cat-elec-tool-05",
    slug: "may-mai-2-da-mai-khuon-thang-mai-nen-be-tong-mai-ban-bosch",
    sku: "BS-GRIND-IND",
    name: "M\xE1y M\xE0i 2 \u0110\xE1, M\xE1y M\xE0i B\xE0n, M\xE0i Khu\xF4n Th\u1EB3ng & M\xE1y M\xE0i N\u1EC1n B\xEA T\xF4ng C\xF4ng Nghi\u1EC7p",
    brand: "Bosch",
    categoryId: "dung-cu-dung-dien",
    subCategory: "M\xE1y m\xE0i chuy\xEAn d\u1EE5ng",
    powerSource: "dien",
    visualKind: "grinder",
    price: 118e4,
    originalPrice: 138e4,
    rating: 4.8,
    reviewCount: 64,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Bosch & Total",
    inStock: true,
    statusLabel: "\u0110\u1EE7 m\xE1y m\xE0i b\xE0n & khu\xF4n",
    shortSummary: "M\xE1y m\xE0i 2 \u0111\xE1 \u0111\u1EC3 b\xE0n 350W, M\xE1y m\xE0i \u0111\xE1/b\xE0n, M\xE1y m\xE0i khu\xF4n th\u1EB3ng 6mm t\u1ED1c \u0111\u1ED9 cao v\xE0 M\xE1y m\xE0i n\u1EC1n b\xEA t\xF4ng.",
    description: "M\xE0i s\u1EAFc m\u0169i khoan dao k\xE9o b\u1EB1ng m\xE1y m\xE0i 2 \u0111\xE1, \u0111\xE1nh b\xF3ng khu\xF4n chi ti\u1EBFt h\u1EB9p b\u1EB1ng m\xE1y m\xE0i th\u1EB3ng.",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 350W-1800W", performance: "2.950 - 28.000 v/p", weight: "1.8 - 11 kg" },
    specs: [
      { label: "Ch\u1EE7ng lo\u1EA1i", value: "M\xE1y m\xE0i 2 \u0111\xE1, M\xE1y m\xE0i b\xE0n, M\xE1y m\xE0i \u0111\xE1, M\xE1y m\xE0i khu\xF4n, M\xE1y m\xE0i th\u1EB3ng, M\xE1y m\xE0i n\u1EC1n b\xEA t\xF4ng" },
      { label: "K\xEDnh ch\u1EAFn tia l\u1EEDa", value: "C\xF3 k\xEDnh ph\xF3ng \u0111\u1EA1i b\u1EA3o v\u1EC7 m\u1EAFt tr\xEAn m\xE1y m\xE0i 2 \u0111\xE1" }
    ],
    variants: [
      { id: "cat-elec-tool-05-die", label: "M\xE1y M\xE0i Khu\xF4n Th\u1EB3ng 6mm 550W Bosch GGS 5000L", price: 125e4, originalPrice: 145e4, inStock: true, sku: "BS-GGS5000L" },
      { id: "cat-elec-tool-05-bench", label: "M\xE1y M\xE0i 2 \u0110\xE1 \u0110\u1EC3 B\xE0n 350W (\u0110\xE1 150mm & 200mm)", price: 118e4, originalPrice: 138e4, inStock: true, sku: "TT-BG3502" },
      { id: "cat-elec-tool-05-floor", label: "M\xE1y M\xE0i N\u1EC1n B\xEA T\xF4ng & Ch\xE0 T\u01B0\u1EDDng \u0110\u0129a 180mm C\xF3 H\xFAt B\u1EE5i", price: 269e4, originalPrice: 31e5, inStock: true, sku: "DK-FL180" }
    ],
    recommendedFor: "X\u01B0\u1EDFng c\u01A1 kh\xED m\xE0i dao, th\u1EE3 \u0111\xE1nh b\xF3ng khu\xF4n m\u1EABu, \u0111\u1ED9i l\xE0m n\u1EC1n b\xEA t\xF4ng"
  },
  {
    id: "cat-elec-tool-06",
    slug: "may-danh-bong-xe-inox-san-go-may-cha-nham-bang-rung-va-may-bao",
    sku: "MK-POLISH-SAND",
    name: "M\xE1y \u0110\xE1nh B\xF3ng (\xD4 T\xF4/Inox/S\xE0n/G\u1ED7/Rung), M\xE1y Ch\xE0 Nh\xE1m (B\u0103ng/Rung/G\u1ED7) & M\xE1y B\xE0o G\u1ED7/B\xE0n",
    brand: "Makita",
    categoryId: "dung-cu-dung-dien",
    subCategory: "M\xE1y \u0111\xE1nh b\xF3ng, Ch\xE0 nh\xE1m & B\xE0o",
    powerSource: "dien",
    visualKind: "grinder",
    price: 139e4,
    originalPrice: 162e4,
    rating: 4.9,
    reviewCount: 79,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Makita & Dekton",
    inStock: true,
    statusLabel: "\u0110i\u1EC1u ch\u1EC9nh 6 c\u1EA5p t\u1ED1c \u0111\u1ED9",
    shortSummary: "M\xE1y \u0111\xE1nh b\xF3ng xe m\xE1y - \xF4 t\xF4, M\xE1y \u0111\xE1nh b\xF3ng inox, M\xE1y \u0111\xE1nh b\xF3ng rung, M\xE1y \u0111\xE1nh b\xF3ng s\xE0n, M\xE1y \u0111\xE1nh b\xF3ng g\u1ED7, M\xE1y ch\xE0 nh\xE1m b\u0103ng, M\xE1y ch\xE0 nh\xE1m rung, M\xE1y ch\xE0 nh\xE1m g\u1ED7 v\xE0 M\xE1y b\xE0o g\u1ED7, M\xE1y b\xE0o b\xE0n.",
    description: "Kh\u1EDFi \u0111\u1ED9ng \xEAm kh\xF4ng v\u0103ng xi \u0111\xE1nh b\xF3ng, \u0111\u1EBF ch\xE0 nh\xE1m h\xFAt b\u1EE5i s\u1EA1ch s\u1EBD cho th\u1EE3 m\u1ED9c v\xE0 ch\u0103m s\xF3c xe.",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 300W-1400W", performance: "Ch\u1EC9nh 6 t\u1ED1c \u0111\u1ED9 \u0111i\u1EC7n t\u1EED", weight: "2.2 - 3.0 kg" },
    specs: [
      { label: "M\xE1y \u0111\xE1nh b\xF3ng", value: "M\xE1y \u0110\xE1nh B\xF3ng Xe M\xE1y - \xD4 T\xF4, M\xE1y \u0111\xE1nh b\xF3ng inox, M\xE1y \u0111\xE1nh b\xF3ng rung, M\xE1y \u0111\xE1nh b\xF3ng s\xE0n, M\xE1y \u0111\xE1nh b\xF3ng g\u1ED7" },
      { label: "Ch\xE0 nh\xE1m & B\xE0o", value: "M\xE1y ch\xE0 nh\xE1m b\u0103ng, M\xE1y ch\xE0 nh\xE1m Rung, M\xE1y ch\xE0 nh\xE1m g\u1ED7, M\xE1y b\xE0o g\u1ED7, M\xE1y b\xE0o b\xE0n" }
    ],
    variants: [
      { id: "cat-elec-tool-06-polish", label: "M\xE1y \u0110\xE1nh B\xF3ng Xe M\xE1y - \xD4 T\xF4, M\xE1y \u0110\xE1nh B\xF3ng Inox / Rung / S\xE0n / G\u1ED7 1400W", price: 139e4, originalPrice: 162e4, inStock: true, sku: "DK-PL180" },
      { id: "cat-elec-tool-06-sand", label: "M\xE1y Ch\xE0 Nh\xE1m B\u0103ng, M\xE1y Ch\xE0 Nh\xE1m Rung & M\xE1y Ch\xE0 Nh\xE1m G\u1ED7 C\xF3 T\xFAi B\u1EE5i", price: 149e4, originalPrice: 175e4, inStock: true, sku: "MT-BO3710" },
      { id: "cat-elec-tool-06-planer", label: "M\xE1y B\xE0o G\u1ED7 82mm & M\xE1y B\xE0o B\xE0n Th\u1EE3 M\u1ED9c", price: 165e4, originalPrice: 189e4, inStock: true, sku: "MT-KP0800" }
    ],
    recommendedFor: "Gara detailing ch\u0103m s\xF3c xe, x\u01B0\u1EDFng m\u1ED9c n\u1ED9i th\u1EA5t, gia c\xF4ng Inox"
  },
  {
    id: "cat-elec-tool-07",
    slug: "may-cua-dia-cua-kiem-cua-long-cua-xich-ban-da-goc-va-may-phay-go-cnc",
    sku: "BS-SAW-ROUTER",
    name: "M\xE1y C\u01B0a (\u0110\u0129a/Ki\u1EBFm/L\u1ECDng/X\xEDch/B\xE0n/\u0110a G\xF3c) & M\xE1y Phay G\u1ED7, M\xE1y Phay CNC",
    brand: "Bosch",
    categoryId: "dung-cu-dung-dien",
    subCategory: "M\xE1y c\u01B0a & M\xE1y phay \u0111i\u1EC7n",
    powerSource: "dien",
    visualKind: "saw",
    price: 159e4,
    originalPrice: 185e4,
    rating: 4.9,
    reviewCount: 91,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Bosch & Makita",
    inStock: true,
    statusLabel: "C\u1EAFt c\u01B0a chu\u1EA9n x\xE1c",
    shortSummary: "M\xE1y c\u01B0a \u0111\u0129a, M\xE1y c\u01B0a ki\u1EBFm, M\xE1y c\u01B0a l\u1ECDng, M\xE1y c\u01B0a x\xEDch, M\xE1y c\u01B0a g\u1ED7, M\xE1y c\u01B0a s\u1EAFt, M\xE1y c\u01B0a b\xE0n, M\xE1y c\u01B0a \u0111a g\xF3c k\xE8m M\xE1y phay g\u1ED7 & M\xE1y phay CNC.",
    description: "\u0110\u1EBF nh\xF4m \u0111\xFAc ph\u1EB3ng ch\xEDnh x\xE1c h\u1ED7 tr\u1EE3 c\u1EAFt nghi\xEAng 45 \u0111\u1ED9, thay l\u01B0\u1EE1i nhanh kh\xF4ng c\u1EA7n c\u1EDD l\xEA.",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 710W-2000W", performance: "\u0110\u01B0\u1EDDng c\u1EAFt m\u1ECBn th\u1EB3ng", weight: "2.4 - 16 kg" },
    specs: [
      { label: "C\xE1c d\xF2ng m\xE1y c\u01B0a", value: "M\xE1y c\u01B0a \u0111\u0129a, M\xE1y c\u01B0a ki\u1EBFm, M\xE1y C\u01B0a L\u1ECDng, M\xE1y c\u01B0a x\xEDch, M\xE1y C\u01B0a G\u1ED7, M\xE1y c\u01B0a s\u1EAFt, M\xE1y c\u01B0a b\xE0n, M\xE1y C\u01B0a \u0110a G\xF3c" },
      { label: "C\xE1c d\xF2ng m\xE1y phay", value: "M\xE1y phay g\u1ED7 tr\u1EE5c 6-12.7mm, M\xE1y phay CNC mini" }
    ],
    variants: [
      { id: "cat-elec-tool-07-jigsaw", label: "M\xE1y C\u01B0a L\u1ECDng & M\xE1y C\u01B0a Ki\u1EBFm + M\xE1y C\u01B0a G\u1ED7 / M\xE1y C\u01B0a S\u1EAFt Bosch", price: 159e4, originalPrice: 185e4, inStock: true, sku: "BS-GST700" },
      { id: "cat-elec-tool-07-miter", label: "M\xE1y C\u01B0a \u0110\u0129a, M\xE1y C\u01B0a B\xE0n, M\xE1y C\u01B0a \u0110a G\xF3c & M\xE1y C\u01B0a X\xEDch \u0110i\u1EC7n", price: 329e4, originalPrice: 379e4, inStock: true, sku: "MT-MLS100" },
      { id: "cat-elec-tool-07-router", label: "M\xE1y Phay G\u1ED7 1600W & B\u1ED9 M\xE1y Phay CNC Mini \u0110\u1EC3 B\xE0n", price: 289e4, originalPrice: 335e4, inStock: true, sku: "DCK-KMR12" }
    ],
    recommendedFor: "Th\u1EE3 m\u1ED9c \u0111\xF3ng t\u1EE7 g\u1ED7, thi c\xF4ng s\xE0n g\u1ED7, qu\u1EA3ng c\xE1o & CNC \u0111i\xEAu kh\u1EAFc"
  },
  // ================= 8. MÁY TỜI ĐIỆN, THIẾT BỊ NÂNG ĐỠ & XE ĐẨY HÀNG =================
  {
    id: "cat-lift-01",
    slug: "may-toi-dien-pa-lang-xich-dien-keo-tay-lac-tay-rua-keo-tay-kep-dam-ton",
    sku: "TT-HOIST-PA500",
    name: "M\xE1y T\u1EDDi \u0110i\u1EC7n, Pa L\u0103ng X\xEDch (\u0110i\u1EC7n/K\xE9o Tay/L\u1EAFc Tay), R\xF9a K\xE9o Tay & K\u1EB9p D\u1EA7m, K\u1EB9p T\xF4n",
    brand: "Total",
    categoryId: "dung-cu-dung-dien",
    subCategory: "M\xE1y t\u1EDDi \u0111i\u1EC7n & Thi\u1EBFt b\u1ECB n\xE2ng \u0111\u1EE1",
    powerSource: "dien",
    visualKind: "generator",
    price: 235e4,
    originalPrice: 275e4,
    rating: 4.9,
    reviewCount: 68,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "N\xE2ng h\u1EA1 500kg - 3 t\u1EA5n",
    shortSummary: "M\xE1y t\u1EDDi \u0111i\u1EC7n PA500/PA1000, Pa l\u0103ng x\xEDch \u0111i\u1EC7n/k\xE9o tay/l\u1EAFc tay, R\xF9a k\xE9o tay ch\u1EA1y d\u1EA7m I v\xE0 K\u1EB9p d\u1EA7m, k\u1EB9p t\xF4n an to\xE0n.",
    description: "Trang b\u1ECB phanh \u0111i\u1EC7n t\u1EEB t\u1EF1 h\xE3m khi m\u1EA5t \u0111i\u1EC7n v\xE0 c\xE1p th\xE9p ch\u1ED1ng xo\u1EAFn ch\u1ECBu t\u1EA3i cao cho c\xF4ng tr\xECnh.",
    highlights: { powerOrVoltage: "\u0110i\u1EC7n 220V / C\u01A1 kh\xED", performance: "T\u1EA3i 500 kg - 3 T\u1EA5n", weight: "11 - 24 kg" },
    specs: [
      { label: "T\u1EDDi & Pa l\u0103ng", value: "M\xE1y t\u1EDDi \u0111i\u1EC7n, Pa l\u0103ng x\xEDch \u0111i\u1EC7n, Pa l\u0103ng x\xEDch k\xE9o tay, Pa l\u0103ng x\xEDch l\u1EAFc tay" },
      { label: "Ph\u1EE5 ki\u1EC7n c\u1EA9u k\xE9o", value: "R\xF9a k\xE9o tay ch\u1EA1y d\u1EA7m, K\u1EB9p d\u1EA7m ch\u1EEF I, K\u1EB9p t\xF4n \u0111\u1EE9ng/ngang" }
    ],
    variants: [
      { id: "cat-lift-01-winch", label: "M\xE1y T\u1EDDi \u0110i\u1EC7n Treo PA500 (T\u1EA3i 500kg \xB7 C\xE1p 20m)", price: 235e4, originalPrice: 275e4, inStock: true, sku: "TT-PA500" },
      { id: "cat-lift-01-chain", label: "Pa L\u0103ng X\xEDch K\xE9o Tay / L\u1EAFc Tay 2 T\u1EA5n + R\xF9a K\xE9o Tay & K\u1EB9p D\u1EA7m/T\xF4n", price: 185e4, originalPrice: 218e4, inStock: true, sku: "TT-HOIST-2T" }
    ],
    recommendedFor: "C\xF4ng tr\xECnh x\xE2y d\u1EF1ng, x\u01B0\u1EDFng c\u01A1 kh\xED c\u1EA9u m\xE1y, kho b\xE3i v\u1EADn chuy\u1EC3n"
  },
  {
    id: "cat-lift-02",
    slug: "xe-nang-hang-xe-nang-dien-xe-nang-ban-pallet-va-con-doi-kich-thuy-luc",
    sku: "GPA-LIFT-PRO",
    name: "Xe N\xE2ng H\xE0ng (\u0110i\u1EC7n / B\xE0n / Pallet) & Con \u0110\u1ED9i - K\xEDch Th\u1EE7y L\u1EF1c (L\xF9n / Th\u01B0\u1EDDng / \u0110\u1ED3ng H\u1ED3 / C\u0103ng C\xE1p)",
    brand: "Total",
    categoryId: "dung-cu-cam-tay",
    subCategory: "Xe n\xE2ng & K\xEDch th\u1EE7y l\u1EF1c",
    powerSource: "thucong",
    visualKind: "handtools",
    price: 95e4,
    originalPrice: 112e4,
    rating: 4.8,
    reviewCount: 44,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "Th\u1EE7y l\u1EF1c si\xEAu kh\u1ECFe",
    featuredGroup: "do-nghe",
    shortSummary: "Thi\u1EBFt b\u1ECB n\xE2ng \u0111\u1EE1 b\xE1n ch\u1EA1y: Xe n\xE2ng h\xE0ng, Xe n\xE2ng \u0111i\u1EC7n, Xe n\xE2ng b\xE0n, Xe n\xE2ng Pallet v\xE0 Con \u0111\u1ED9i k\xEDch th\u1EE7y l\u1EF1c (l\xF9n, th\u01B0\u1EDDng, \u0111\u1ED3ng h\u1ED3, k\xEDch c\u0103ng c\xE1p).",
    description: "B\u01A1m th\u1EE7y l\u1EF1c ph\u1EDBt \u0111\xF4i ch\u1ED1ng x\xEC d\u1EA7u, n\xE2ng pallet h\xE0ng 2.5 t\u1EA5n nh\u1EB9 nh\xE0ng v\xE0 k\xEDch g\u1EA7m xe t\u1EA3i an to\xE0n.",
    highlights: { powerOrVoltage: "Th\u1EE7y l\u1EF1c / Pin 48V", performance: "N\xE2ng 2 - 20 T\u1EA5n", weight: "5.5 - 72 kg" },
    specs: [
      { label: "Xe n\xE2ng h\xE0ng", value: "Xe n\xE2ng tay Pallet 2.5T, Xe n\xE2ng b\xE0n 350kg, Xe n\xE2ng \u0111i\u1EC7n b\xE1n t\u1EF1 \u0111\u1ED9ng" },
      { label: "Con \u0111\u1ED9i - K\xEDch th\u1EE7y l\u1EF1c", value: "Con \u0111\u1ED9i l\xF9n, Con \u0111\u1ED9i th\u01B0\u1EDDng, Con \u0111\u1ED9i \u0111\u1ED3ng h\u1ED3, K\xEDch c\u0103ng c\xE1p" }
    ],
    variants: [
      { id: "cat-lift-02-jack", label: "Con \u0110\u1ED9i K\xEDch Th\u1EE7y L\u1EF1c 10 T\u1EA5n (L\xF9n/Th\u01B0\u1EDDng/\u0110\u1ED3ng H\u1ED3/K\xEDch C\u0103ng C\xE1p)", price: 95e4, originalPrice: 112e4, inStock: true, sku: "TT-JACK10T" },
      { id: "cat-lift-02-pallet", label: "Xe N\xE2ng H\xE0ng Pallet Th\u1EE7y L\u1EF1c 2.5 T\u1EA5n & Xe N\xE2ng B\xE0n", price: 549e4, originalPrice: 62e5, inStock: true, sku: "GPA-PALLET25" },
      { id: "cat-lift-02-elec", label: "Xe N\xE2ng \u0110i\u1EC7n B\xE1n T\u1EF1 \u0110\u1ED9ng 1.5 T\u1EA5n Cao 3m", price: 189e5, originalPrice: 215e5, inStock: true, sku: "GPA-ELIFT15" }
    ],
    recommendedFor: "Kho x\u01B0\u1EDFng logistics, gara s\u1EEDa xe t\u1EA3i/\xF4 t\xF4, b\u1ED1c x\u1EBFp si\xEAu th\u1ECB"
  },
  {
    id: "cat-lift-03",
    slug: "xe-day-hang-gap-gon-inox-san-nhua-co-luoi-2-4-banh-ve-sinh-va-xe-rua",
    sku: "NK-CART-PRO",
    name: "Xe \u0110\u1EA9y H\xE0ng (G\u1EA5p G\u1ECDn/Inox/S\xE0n Nh\u1EF1a/C\xF3 L\u01B0\u1EDBi/2-4 B\xE1nh/Mini/\u0110i Ch\u1EE3/V\u1EC7 Sinh) & Xe R\xF9a",
    brand: "Nikawa",
    categoryId: "dung-cu-cam-tay",
    subCategory: "Xe \u0111\u1EA9y h\xE0ng & Xe r\xF9a",
    powerSource: "thucong",
    visualKind: "ladder",
    price: 89e4,
    originalPrice: 105e4,
    rating: 4.9,
    reviewCount: 132,
    warrantyMonths: 18,
    origin: "Ch\xEDnh h\xE3ng Nikawa & Stanley",
    inStock: true,
    statusLabel: "B\xE1nh PU \xEAm kh\xF4ng \u1ED3n",
    featuredGroup: "do-nghe",
    shortSummary: "\u0110\u1EE7 m\u1EABu Xe \u0110\u1EA9y H\xE0ng G\u1EA5p G\u1ECDn, Xe \u0110\u1EA9y H\xE0ng Inox, Xe \u0110\u1EA9y H\xE0ng S\xE0n Nh\u1EF1a, Xe \u0110\u1EA9y H\xE0ng C\xF3 L\u01B0\u1EDBi, Xe \u0110\u1EA9y H\xE0ng Mini, Xe \u0110\u1EA9y 2 B\xE1nh, Xe \u0110\u1EA9y 4 B\xE1nh, Xe \u0110\u1EA9y \u0110i Ch\u1EE3, Xe \u0110\u1EA9y V\u1EC7 Sinh, C\xE0ng & B\xE1nh Xe \u0110\u1EA9y, Xe R\xF9a (B\xE1nh & Th\xF9ng Xe R\xF9a).",
    description: "Khung th\xE9p/Inox d\xE0y ch\u1ECBu t\u1EA3i 150-300kg, tay \u0111\u1EA9y g\u1EA5p g\u1ECDn v\u1EEBa c\u1ED1p xe \xF4 t\xF4 ho\u1EB7c ch\u1EDF v\u1EADt li\u1EC7u x\xE2y d\u1EF1ng.",
    highlights: { powerOrVoltage: "Th\xE9p / Inox / Nh\u1EF1a PP", performance: "T\u1EA3i tr\u1ECDng 150 - 300 kg", weight: "6.8 - 14 kg" },
    specs: [
      { label: "C\xE1c lo\u1EA1i xe \u0111\u1EA9y", value: "Xe \u0110\u1EA9y H\xE0ng G\u1EA5p G\u1ECDn, Xe \u0110\u1EA9y H\xE0ng Mini, Xe \u0110\u1EA9y 2 B\xE1nh, Xe \u0110\u1EA9y 4 b\xE1nh, Xe \u0110\u1EA9y H\xE0ng S\xE0n Nh\u1EF1a, Xe \u0110\u1EA9y H\xE0ng Inox, Xe \u0110\u1EA9y H\xE0ng C\xF3 L\u01B0\u1EDBi, Xe \u0110\u1EA9y \u0110i Ch\u1EE3, Xe \u0111\u1EA9y v\u1EC7 sinh" },
      { label: "Xe r\xF9a & Ph\u1EE5 t\xF9ng", value: "Xe r\xF9a th\xF9ng t\xF4n, Th\xF9ng xe r\xF9a, B\xE1nh xe r\xF9a, B\xE1nh xe \u0111\u1EA9y, C\xE0ng b\xE1nh xe" }
    ],
    variants: [
      { id: "cat-lift-03-fold", label: "Xe \u0110\u1EA9y H\xE0ng 4 B\xE1nh \xB7 Xe \u0110\u1EA9y H\xE0ng S\xE0n Nh\u1EF1a G\u1EA5p G\u1ECDn 150kg (Xe \u0110\u1EA9y H\xE0ng Mini / Xe \u0110\u1EA9y \u0110i Ch\u1EE3)", price: 89e4, originalPrice: 105e4, inStock: true, sku: "NK-FCD150" },
      { id: "cat-lift-03-inox", label: "Xe \u0110\u1EA9y H\xE0ng Inox / Xe \u0110\u1EA9y H\xE0ng C\xF3 L\u01B0\u1EDBi / Xe \u0110\u1EA9y 2 B\xE1nh & Xe \u0110\u1EA9y V\u1EC7 Sinh 300kg", price: 169e4, originalPrice: 195e4, inStock: true, sku: "NK-W300" },
      { id: "cat-lift-03-barrow", label: "Xe R\xF9a C\xF4ng Tr\xECnh + B\xE1nh Xe R\xF9a & C\xE0ng B\xE1nh Xe \u0110\u1EA9y", price: 78e4, originalPrice: 92e4, inStock: true, sku: "GPA-BARROW" }
    ],
    recommendedFor: "Kho h\xE0ng, chung c\u01B0, c\xF4ng tr\xECnh x\xE2y d\u1EF1ng, nh\xE0 h\xE0ng kh\xE1ch s\u1EA1n"
  },
  // ================= 9. THANG NHÔM AN TOÀN ĐẦY ĐỦ =================
  {
    id: "cat-ladder-01",
    slug: "thang-nhom-ghe-tay-vin-2-3-4-5-6-bac-ban-to-an-toan-nikawa",
    sku: "NK-NKA-04",
    name: "Thang Nh\xF4m Gh\u1EBF Tay V\u1ECBn 2\u20136 B\u1EADc B\u1EA3n To An To\xE0n (Gia \u0110\xECnh & Ng\u01B0\u1EDDi L\u1EDBn Tu\u1ED5i)",
    brand: "Nikawa",
    categoryId: "thang",
    subCategory: "Thang nh\xF4m gh\u1EBF",
    powerSource: "thucong",
    visualKind: "ladder",
    price: 115e4,
    originalPrice: 135e4,
    rating: 4.9,
    reviewCount: 158,
    warrantyMonths: 18,
    origin: "Ch\xEDnh h\xE3ng Nikawa \xB7 Chu\u1EA9n EN131",
    inStock: true,
    statusLabel: "B\u1EA3n b\u1EADc r\u1ED9ng 18cm",
    featuredGroup: "thang-nhom",
    showcaseTag: "\u0110o l\u01B0\u1EDDng & Thang",
    shortSummary: "\u0110\u1EE7 k\xEDch c\u1EE1 Thang Nh\xF4m Gh\u1EBF 2 B\u1EADc, Thang Nh\xF4m Gh\u1EBF 3 B\u1EADc, Thang Nh\xF4m Gh\u1EBF 4 B\u1EADc, Thang Nh\xF4m Gh\u1EBF 5 B\u1EADc, Thang Nh\xF4m Gh\u1EBF 6 B\u1EADc c\xF3 tay v\u1ECBn cao ch\u1EAFc ch\u1EAFn.",
    description: "B\u1EADc thang v\xE2n ch\u1ED1ng tr\u01B0\u1EE3t r\u1ED9ng r\xE3i, \u0111\u1EE9ng hai ch\xE2n tho\u1EA3i m\xE1i khi th\u1EAFp h\u01B0\u01A1ng, lau t\u1EE7 k\xEDnh ho\u1EB7c s\u1EEDa \u0111\xE8n.",
    highlights: { powerOrVoltage: "H\u1EE3p kim nh\xF4m T6063", performance: "T\u1EA3i tr\u1ECDng 150 kg", weight: "4.5 - 7.8 kg" },
    specs: [
      { label: "Chi\u1EC1u cao phi\xEAn b\u1EA3n", value: "Thang Nh\xF4m Gh\u1EBF 2 B\u1EADc, Thang Nh\xF4m Gh\u1EBF 3 B\u1EADc, Thang Nh\xF4m Gh\u1EBF 4 B\u1EADc, Thang Nh\xF4m Gh\u1EBF 5 B\u1EADc, Thang Nh\xF4m Gh\u1EBF 6 B\u1EADc" },
      { label: "An to\xE0n", value: "Ch\xE2n b\u1ECDc \u0111\u1EBF cao su ch\u1ED1ng tr\u01B0\u1EE3t, ch\u1ED1t kh\xF3a t\u1EF1 \u0111\u1ED9ng" }
    ],
    variants: [
      { id: "cat-ladder-01-3b", label: "Thang Nh\xF4m Gh\u1EBF 2 B\u1EADc & Thang Nh\xF4m Gh\u1EBF 3 B\u1EADc Tay V\u1ECBn Gia \u0110\xECnh", price: 95e4, originalPrice: 112e4, inStock: true, sku: "NK-NKA03" },
      { id: "cat-ladder-01-4b", label: "Thang Nh\xF4m Gh\u1EBF 4 B\u1EADc B\u1EA3n To (Cao 1m)", price: 115e4, originalPrice: 135e4, inStock: true, sku: "NK-NKA04" },
      { id: "cat-ladder-01-6b", label: "Thang Nh\xF4m Gh\u1EBF 5 B\u1EADc & Thang Nh\xF4m Gh\u1EBF 6 B\u1EADc Tay V\u1ECBn Cao", price: 149e4, originalPrice: 175e4, inStock: true, sku: "NK-NKA06" }
    ],
    recommendedFor: "Gia \u0111\xECnh, ng\u01B0\u1EDDi l\u1EDBn tu\u1ED5i, c\u0103n h\u1ED9 chung c\u01B0, c\u1EEDa h\xE0ng"
  },
  {
    id: "cat-ladder-02",
    slug: "thang-nhom-rut-don-gap-xep-4-doan-chu-a-thang-cach-dien-thang-day-thoat-hiem",
    sku: "NK-LADDER-PRO",
    name: "Thang Nh\xF4m Ch\u1EEF A, R\xFAt \u0110\u01A1n/\u0110\xF4i, G\u1EA5p 4 \u0110o\u1EA1n, Th\u1EB3ng, Tr\u01B0\u1EE3t, C\xE1ch \u0110i\u1EC7n & Thang D\xE2y Tho\xE1t Hi\u1EC3m",
    brand: "Nikawa",
    categoryId: "thang",
    subCategory: "Thang c\xF4ng tr\xECnh, C\xE1ch \u0111i\u1EC7n & Tho\xE1t hi\u1EC3m",
    powerSource: "thucong",
    visualKind: "ladder",
    price: 169e4,
    originalPrice: 198e4,
    rating: 4.9,
    reviewCount: 94,
    warrantyMonths: 18,
    origin: "Nh\u1EADp kh\u1EA9u H\xE0n Qu\u1ED1c & Nh\u1EADt B\u1EA3n",
    inStock: true,
    statusLabel: "\u0110\u1EE7 chi\u1EC1u cao 2m - 5m",
    featuredGroup: "thang-nhom",
    showcaseTag: "\u0110o l\u01B0\u1EDDng & Thang",
    shortSummary: "Thang Nh\xF4m Ch\u1EEF A, Thang Nh\xF4m R\xFAt Ch\u1EEF A, Thang Nh\xF4m R\xFAt \u0110\u01A1n, Thang Nh\xF4m G\u1EA5p - X\u1EBFp, Thang Nh\xF4m G\u1EA5p Ch\u1EEF A, Thang Nh\xF4m G\u1EA5p 4 \u0110o\u1EA1n, Thang Nh\xF4m Tr\u01B0\u1EE3t, Thang Nh\xF4m Th\u1EB3ng, Thang Nh\xF4m 2m/3m/4m/5m H\xE0n Qu\u1ED1c, Thang C\xE1ch \u0110i\u1EC7n & Thang D\xE2y Tho\xE1t Hi\u1EC3m.",
    description: "\u0110\xE1p \u1EE9ng m\u1ECDi c\xF4ng vi\u1EC7c: thang s\u1EE3i th\u1EE7y tinh c\xE1ch \u0111i\u1EC7n cho th\u1EE3 \u0111i\u1EC7n l\u1EF1c, thang g\u1EA5p 4 \u0111o\u1EA1n l\xE0m gi\xE0n gi\xE1o v\xE0 thang d\xE2y tho\xE1t hi\u1EC3m chung c\u01B0.",
    highlights: { powerOrVoltage: "Nh\xF4m T6063 / S\u1EE3i th\u1EE7y tinh", performance: "Cao 2m - 5m \xB7 150 kg", weight: "7.5 - 15 kg" },
    specs: [
      { label: "Thang nh\xF4m c\xF4ng tr\xECnh", value: "Thang Nh\xF4m Ch\u1EEF A, Thang Nh\xF4m R\xFAt Ch\u1EEF A, Thang Nh\xF4m R\xFAt \u0110\u01A1n, Thang Nh\xF4m R\xFAt \u0110\xF4i, Thang Nh\xF4m G\u1EA5p - X\u1EBFp, Thang Nh\xF4m G\u1EA5p Ch\u1EEF A, Thang Nh\xF4m G\u1EA5p 4 \u0110o\u1EA1n, Thang Nh\xF4m B\xE0n, Thang Nh\xF4m Tr\u01B0\u1EE3t, Thang Nh\xF4m Th\u1EB3ng" },
      { label: "Chi\u1EC1u cao & Chuy\xEAn d\u1EE5ng", value: "Thang Nh\xF4m 2m, Thang nh\xF4m 3m, Thang Nh\xF4m 4m, Thang nh\xF4m 5m, Thang Nh\xF4m H\xE0n Qu\u1ED1c, Thang c\xE1ch \u0111i\u1EC7n, Thang d\xE2y tho\xE1t hi\u1EC3m, C\u1EA7u thang g\xE1c, Ph\u1EE5 ki\u1EC7n thang nh\xF4m" }
    ],
    variants: [
      { id: "cat-ladder-02-fold4", label: "Thang Nh\xF4m G\u1EA5p - X\u1EBFp Ch\u1EEF A / Thang Nh\xF4m G\u1EA5p 4 \u0110o\u1EA1n (Thang Nh\xF4m 2m - 4m)", price: 169e4, originalPrice: 198e4, inStock: true, sku: "NK-NKG44" },
      { id: "cat-ladder-02-single", label: "Thang Nh\xF4m R\xFAt \u0110\u01A1n / R\xFAt Ch\u1EEF A / Thang Nh\xF4m Th\u1EB3ng / Tr\u01B0\u1EE3t (3m - 5m H\xE0n Qu\u1ED1c)", price: 195e4, originalPrice: 229e4, inStock: true, sku: "NK-NK38" },
      { id: "cat-ladder-02-insul", label: "Thang C\xE1ch \u0110i\u1EC7n S\u1EE3i Th\u1EE7y Tinh & Thang D\xE2y Tho\xE1t Hi\u1EC3m + C\u1EA7u Thang G\xE1c & Ph\u1EE5 Ki\u1EC7n", price: 249e4, originalPrice: 289e4, inStock: true, sku: "NK-INSUL-ESC" }
    ],
    recommendedFor: "Th\u1EE3 \u0111i\u1EC7n l\u1EF1c, l\u1EAFp \u0111\u1EB7t camera, b\u1EA3o tr\xEC nh\xE0 x\u01B0\u1EDFng, tho\xE1t hi\u1EC3m nh\xE0 cao t\u1EA7ng"
  },
  // ================= 10. MÁY HÀN & PHỤ KIỆN HÀN BỔ SUNG =================
  {
    id: "cat-weld-01",
    slug: "may-han-da-chuc-nang-co2-han-cuon-mini-gia-dinh-han-bam-han-nhua-sac-ac-quy",
    sku: "JS-MULTI-WELD",
    name: "M\xE1y H\xE0n \u0110a Ch\u1EE9c N\u0103ng (CO2/Cu\u1ED9n/2-3 Ch\u1EE9c N\u0103ng/Mini), H\xE0n B\u1EA5m/L\u0103n/N\u1ED1i, H\xE0n Nh\u1EF1a & S\u1EA1c \u1EAEc Quy",
    brand: "Jasic",
    categoryId: "may-han-phu-kien",
    subCategory: "M\xE1y h\xE0n \u0111a n\u0103ng & Chuy\xEAn d\u1EE5ng",
    powerSource: "dien",
    visualKind: "welder",
    price: 219e4,
    originalPrice: 259e4,
    rating: 4.8,
    reviewCount: 73,
    warrantyMonths: 18,
    origin: "Ch\xEDnh h\xE3ng Jasic & Dekton",
    inStock: true,
    statusLabel: "\u0110a d\u1EA1ng c\xF4ng ngh\u1EC7 h\xE0n",
    featuredGroup: "may-han",
    showcaseTag: "M\xE1y h\xE0n Mig",
    shortSummary: "M\xE1y H\xE0n 2 Ch\u1EE9c N\u0103ng, M\xE1y H\xE0n 3 Ch\u1EE9c N\u0103ng, M\xE1y H\xE0n Inox, M\xE1y H\xE0n S\u1EAFt, M\xE1y H\xE0n CO2, M\xE1y H\xE0n Cu\u1ED9n, M\xE1y H\xE0n Mini Gia \u0110\xECnh, M\xE1y H\xE0n T\u1EF1 \u0110\u1ED9ng, M\xE1y H\xE0n B\u1EA5m, M\xE1y H\xE0n L\u0103n, M\xE1y H\xE0n N\u1ED1i, M\xE1y H\xE0n Nh\u1EF1a & M\xE1y S\u1EA1c B\xECnh \u1EAEc Quy.",
    description: "Ph\u1EE7 \u0111\u1EA7y \u0111\u1EE7 c\xE1c d\xF2ng M\xE1y H\xE0n S\u1EAFt, M\xE1y H\xE0n Inox c\xF4ng ngh\u1EC7 Nh\u1EADt B\u1EA3n & Vi\u1EC7t Nam t\u1EEB gia \u0111\xECnh t\u1EDBi x\u01B0\u1EDFng c\xF4ng nghi\u1EC7p.",
    highlights: { powerOrVoltage: "Inverter IGBT 220V/380V", performance: "D\xF2ng h\xE0n 200A - 350A", weight: "3.8 - 18 kg" },
    specs: [
      { label: "H\xE0n \u0111a n\u0103ng & CO2", value: "M\xE1y H\xE0n 2 Ch\u1EE9c N\u0103ng, M\xE1y H\xE0n 3 Ch\u1EE9c N\u0103ng, M\xE1y H\xE0n CO2, M\xE1y H\xE0n Cu\u1ED9n, M\xE1y H\xE0n Inox, M\xE1y H\xE0n S\u1EAFt, M\xE1y H\xE0n Mini Gia \u0110\xECnh" },
      { label: "Chuy\xEAn bi\u1EC7t & S\u1EA1c b\xECnh", value: "M\xE1y h\xE0n b\u1EA5m, M\xE1y h\xE0n l\u0103n, M\xE1y h\xE0n n\u1ED1i, M\xE1y H\xE0n T\u1EF1 \u0110\u1ED9ng, M\xE1y H\xE0n Nh\u1EF1a, M\xE1y S\u1EA1c B\xECnh \u1EAEc Quy" }
    ],
    variants: [
      { id: "cat-weld-01-mini", label: "M\xE1y H\xE0n Mini Gia \u0110\xECnh / M\xE1y H\xE0n Nh\u1EF1a PPR + M\xE1y S\u1EA1c B\xECnh \u1EAEc Quy 12V/24V", price: 149e4, originalPrice: 179e4, inStock: true, sku: "DK-MINI-PPR" },
      { id: "cat-weld-01-3in1", label: "M\xE1y H\xE0n 3 Ch\u1EE9c N\u0103ng / M\xE1y H\xE0n 2 Ch\u1EE9c N\u0103ng (MIG CO2 / Cu\u1ED9n / Que / TIG \xB7 M\xE1y H\xE0n Inox & S\u1EAFt)", price: 485e4, originalPrice: 549e4, inStock: true, sku: "JS-MIG250-3IN1" },
      { id: "cat-weld-01-spot", label: "M\xE1y H\xE0n B\u1EA5m / M\xE1y H\xE0n L\u0103n / M\xE1y H\xE0n N\u1ED1i & M\xE1y H\xE0n T\u1EF1 \u0110\u1ED9ng C\xF4ng Nghi\u1EC7p", price: 69e5, originalPrice: 78e5, inStock: true, sku: "JS-SPOT-IND" }
    ],
    recommendedFor: "Gia \u0111\xECnh, x\u01B0\u1EDFng c\u01A1 kh\xED c\u1EEDa s\u1EAFt, gara \u0111\u1ED3ng s\u01A1n, thi c\xF4ng \u1ED1ng n\u01B0\u1EDBc PPR"
  },
  {
    id: "cat-weld-02",
    slug: "bo-phu-kien-han-ke-goc-kim-han-que-han-day-han-gio-da-mo-han-chi-dong-ho-argon-co2",
    sku: "JS-WELD-ACC-FULL",
    name: "Ph\u1EE5 Ki\u1EC7n H\xE0n: Ke G\xF3c, Que & D\xE2y H\xE0n, K\xECm/C\xE1p H\xE0n, Kim H\xE0n TIG, S\xFAng H\xE0n, M\u1ECF H\xE0n Ch\xEC & \u0110\u1ED3ng H\u1ED3 Argon/CO2",
    brand: "Jasic",
    categoryId: "may-han-phu-kien",
    subCategory: "Ph\u1EE5 ki\u1EC7n h\xE0n",
    powerSource: "thucong",
    visualKind: "welding-accessory",
    price: 36e4,
    originalPrice: 43e4,
    rating: 4.9,
    reviewCount: 109,
    warrantyMonths: 6,
    origin: "Ch\xEDnh h\xE3ng Jasic & Total",
    inStock: true,
    statusLabel: "\u0110\u1EE7 v\u1EADt t\u01B0 ti\xEAu hao h\xE0n",
    featuredGroup: "phu-kien-may-han",
    showcaseTag: "Ph\u1EE5 ki\u1EC7n Que",
    shortSummary: "Ke g\xF3c h\xE0n nam ch\xE2m, Que h\xE0n, Cu\u1ED9n d\xE2y h\xE0n, Thu\u1ED1c h\xE0n, K\xECm h\xE0n, C\xE1p h\xE0n, Kim H\xE0n Tig, S\xFAng H\xE0n, M\u1ECF h\xE0n ch\xEC/thi\u1EBFc/\u0111i\u1EC7n t\u1EED, M\u1EE1 h\xE0n, H\xE0n gi\xF3 \u0111\xE1, \u0110\u1ED3ng h\u1ED3 Argon/CO2 & B\xECnh kh\xED Argon.",
    description: "Tr\u1ECDn b\u1ED9 v\u1EADt t\u01B0 v\xE0 ph\u1EE5 ki\u1EC7n b\u1EA3o h\u1ED9 h\xE0n ch\xEDnh h\xE3ng \u0111\u1EA3m b\u1EA3o m\u1ED1i h\xE0n ng\u1EA5u \u0111\u1EB9p v\xE0 an to\xE0n d\xF2ng t\u1EA3i.",
    highlights: { powerOrVoltage: "\u0110\u1ED3ng nguy\xEAn ch\u1EA5t & Nam ch\xE2m", performance: "T\u1EA3i 300A - 500A", weight: "2.1 kg" },
    specs: [
      { label: "V\u1EADt t\u01B0 & K\xECm c\xE1p", value: "Ke g\xF3c h\xE0n, Que h\xE0n, Cu\u1ED9n d\xE2y h\xE0n, Thu\u1ED1c h\xE0n, K\xECm h\xE0n, C\xE1p h\xE0n, Kim H\xE0n Tig, S\xFAng H\xE0n, D\u1EE5ng c\u1EE5 b\u1EA3o h\u1ED9 h\xE0n" },
      { label: "Kh\xED & \u0110i\u1EC7n t\u1EED", value: "\u0110\u1ED3ng h\u1ED3 Argon, \u0110\u1ED3ng h\u1ED3 kh\xED CO2, B\xECnh kh\xED Argon, Ph\u1EE5 ki\u1EC7n h\xE0n gi\xF3 \u0111\xE1, M\u1ECF h\xE0n ch\xEC/thi\u1EBFc/\u0111i\u1EC7n t\u1EED, M\u1EE1 h\xE0n" }
    ],
    variants: [
      { id: "cat-weld-02-stick", label: "Combo 2 Ke G\xF3c H\xE0n + K\xECm H\xE0n 500A + C\xE1p H\xE0n + S\xFAng H\xE0n & Kim H\xE0n Tig / Que & D\xE2y H\xE0n", price: 45e4, originalPrice: 54e4, inStock: true, sku: "JS-ACC-STICK" },
      { id: "cat-weld-02-gas", label: "\u0110\u1ED3ng H\u1ED3 Kh\xED Argon / CO2 + Van Ch\u1ED1ng Ch\xE1y Ng\u01B0\u1EE3c H\xE0n Gi\xF3 \u0110\xE1 + B\xECnh Kh\xED", price: 69e4, originalPrice: 82e4, inStock: true, sku: "JS-ACC-GAS" },
      { id: "cat-weld-02-elec", label: "M\u1ECF H\xE0n Ch\xEC / Thi\u1EBFc \u0110i\u1EC7n T\u1EED + M\u1EE1 H\xE0n & Thu\u1ED1c H\xE0n", price: 24e4, originalPrice: 295e3, inStock: true, sku: "TT-SOLDER-SET" }
    ],
    recommendedFor: "Th\u1EE3 h\xE0n que/MIG/TIG/Gi\xF3 \u0111\xE1, th\u1EE3 s\u1EEDa m\u1EA1ch \u0111i\u1EC7n t\u1EED"
  },
  // ================= 11. DỤNG CỤ CÁCH ĐIỆN & BẢO HỘ LAO ĐỘNG =================
  {
    id: "cat-safety-01",
    slug: "bo-dung-cu-cach-dien-gang-tay-ung-sao-ghe-cach-dien-ha-trung-the",
    sku: "GPA-INSUL-10KV",
    name: "D\u1EE5ng C\u1EE5 C\xE1ch \u0110i\u1EC7n: G\u0103ng Tay C\xE1ch \u0110i\u1EC7n, \u1EE6ng C\xE1ch \u0110i\u1EC7n, S\xE0o C\xE1ch \u0110i\u1EC7n & Gh\u1EBF C\xE1ch \u0110i\u1EC7n",
    brand: "Total",
    categoryId: "bao-ho-lao-dong",
    subCategory: "D\u1EE5ng c\u1EE5 c\xE1ch \u0111i\u1EC7n",
    powerSource: "thucong",
    visualKind: "safety",
    price: 68e4,
    originalPrice: 79e4,
    rating: 4.9,
    reviewCount: 47,
    warrantyMonths: 12,
    origin: "\u0110\u1EA1t chu\u1EA9n c\xE1ch \u0111i\u1EC7n IEC",
    inStock: true,
    statusLabel: "Ki\u1EC3m \u0111\u1ECBnh 10kV - 35kV",
    featuredGroup: "bao-ho-lao-dong",
    shortSummary: "Trang b\u1ECB an to\xE0n \u0111i\u1EC7n chuy\xEAn d\u1EE5ng g\u1ED3m G\u0103ng tay c\xE1ch \u0111i\u1EC7n, \u1EE6ng c\xE1ch \u0111i\u1EC7n, S\xE0o c\xE1ch \u0111i\u1EC7n thao t\xE1c v\xE0 Gh\u1EBF c\xE1ch \u0111i\u1EC7n.",
    description: "Cao su t\u1EF1 nhi\xEAn c\xE1ch \u0111i\u1EC7n cao \xE1p kh\xF4ng d\u1EABn \u0111i\u1EC7n, b\u1EA3o v\u1EC7 k\u1EF9 thu\u1EADt vi\xEAn thao t\xE1c \u0111\xF3ng c\u1EAFt t\u1EE7 \u0111i\u1EC7n v\xE0 tr\u1EA1m bi\u1EBFn \xE1p.",
    highlights: { powerOrVoltage: "C\xE1ch \u0111i\u1EC7n 10kV - 35kV", performance: "Cao su thi\xEAn nhi\xEAn \u0111\xFAc li\u1EC1n", weight: "1.4 kg" },
    specs: [
      { label: "Trang b\u1ECB g\u1ED3m", value: "G\u0103ng tay c\xE1ch \u0111i\u1EC7n, \u1EE6ng c\xE1ch \u0111i\u1EC7n, S\xE0o c\xE1ch \u0111i\u1EC7n, Gh\u1EBF c\xE1ch \u0111i\u1EC7n" },
      { label: "Ti\xEAu chu\u1EA9n", value: "TCVN & IEC 60903 ki\u1EC3m \u0111\u1ECBnh an to\xE0n \u0111i\u1EC7n" }
    ],
    variants: [
      { id: "cat-safety-01-glove", label: "B\u1ED9 G\u0103ng Tay C\xE1ch \u0110i\u1EC7n + \u1EE6ng C\xE1ch \u0110i\u1EC7n (10kV - 24kV)", price: 68e4, originalPrice: 79e4, inStock: true, sku: "GPA-GLOVE-BOOT" },
      { id: "cat-safety-01-pole", label: "S\xE0o C\xE1ch \u0110i\u1EC7n Thao T\xE1c 35kV + Gh\u1EBF C\xE1ch \u0110i\u1EC7n Cao Su", price: 195e4, originalPrice: 229e4, inStock: true, sku: "GPA-POLE-BENCH" }
    ],
    recommendedFor: "Th\u1EE3 \u0111i\u1EC7n l\u1EF1c, k\u1EF9 s\u01B0 v\u1EADn h\xE0nh t\u1EE7 \u0111i\u1EC7n c\xF4ng nghi\u1EC7p, tr\u1EA1m bi\u1EBFn \xE1p"
  },
  {
    id: "cat-safety-02",
    slug: "giay-bao-ho-mui-thep-kinh-bao-ho-non-bao-ho-gang-tay-va-khau-trang-mat-na",
    sku: "TT-SAFE-BOOTS",
    name: "Gi\xE0y B\u1EA3o H\u1ED9 M\u0169i Th\xE9p, K\xEDnh B\u1EA3o H\u1ED9, N\xF3n B\u1EA3o H\u1ED9, G\u0103ng Tay, Bao Tay & Kh\u1EA9u Trang / M\u1EB7t N\u1EA1",
    brand: "Total",
    categoryId: "bao-ho-lao-dong",
    subCategory: "B\u1EA3o h\u1ED9 c\xE1 nh\xE2n",
    powerSource: "thucong",
    visualKind: "safety",
    price: 49e4,
    originalPrice: 59e4,
    rating: 4.9,
    reviewCount: 164,
    warrantyMonths: 6,
    origin: "Ch\xEDnh h\xE3ng Total & 3M",
    inStock: true,
    statusLabel: "Ch\u1ED1ng \u0111inh, ch\u1ED1ng va \u0111\u1EADp",
    featuredGroup: "bao-ho-lao-dong",
    shortSummary: "Gi\xE0y b\u1EA3o h\u1ED9 m\u0169i th\xE9p \u0111\u1EBF l\xF3t ch\u1ED1ng \u0111inh, N\xF3n b\u1EA3o h\u1ED9 ABS, K\xEDnh b\u1EA3o h\u1ED9, G\u0103ng Tay B\u1EA3o H\u1ED9, Bao Tay B\u1EA3o H\u1ED9 v\xE0 Kh\u1EA9u trang, m\u1EB7t n\u1EA1 ph\xF2ng b\u1EE5i h\xF3a ch\u1EA5t.",
    description: "\u0110\u1EE7 k\xEDch c\u1EE1 gi\xE0y b\u1EA3o h\u1ED9 t\u1EEB size 38-44, tho\xE1ng kh\xED nh\u1EB9 ch\xE2n c\xF9ng m\u1EB7t n\u1EA1 l\u1ECDc b\u1EE5i m\u1ECBn v\xE0 h\xF3a ch\u1EA5t s\u01A1n.",
    highlights: { powerOrVoltage: "Da th\u1EADt & Nh\u1EF1a ABS", performance: "M\u0169i th\xE9p ch\u1ECBu 200J", weight: "1.1 kg" },
    specs: [
      { label: "Ch\u1EE7ng lo\u1EA1i", value: "Gi\xE0y B\u1EA3o H\u1ED9, N\xF3n B\u1EA3o H\u1ED9, K\xEDnh B\u1EA3o H\u1ED9, G\u0103ng Tay B\u1EA3o H\u1ED9, Bao Tay, Kh\u1EA9u Trang, M\u1EB7t N\u1EA1" },
      { label: "Ti\xEAu chu\u1EA9n", value: "EN ISO 20345 (S3) ch\u1ED1ng \u0111\xE2m xuy\xEAn & tr\u01A1n tr\u01B0\u1EE3t" }
    ],
    variants: [
      { id: "cat-safety-02-shoes", label: "Gi\xE0y B\u1EA3o H\u1ED9 M\u0169i Th\xE9p Ch\u1ED1ng \u0110inh Total (Size 39\u201343)", price: 49e4, originalPrice: 59e4, inStock: true, sku: "TT-TSP301" },
      { id: "cat-safety-02-mask", label: "Combo N\xF3n B\u1EA3o H\u1ED9 + K\xEDnh B\u1EA3o H\u1ED9 + G\u0103ng Tay B\u1EA3o H\u1ED9 + Kh\u1EA9u Trang, M\u1EB7t N\u1EA1 L\u1ECDc B\u1EE5i", price: 32e4, originalPrice: 39e4, inStock: true, sku: "TT-MASK-CAP" }
    ],
    recommendedFor: "C\xF4ng nh\xE2n c\xF4ng tr\xECnh, th\u1EE3 phun s\u01A1n, th\u1EE3 c\u01A1 kh\xED nh\xE0 x\u01B0\u1EDFng"
  }
];

// src/data/products.ts
var HERO_BANNER_IMAGE = PUBLIC_IMAGES.heroWorkshop;
var BASE_PRODUCTS = [
  {
    id: "vl-drill-01",
    slug: "may-khoan-pin-khong-choi-than-milwaukee-m18-fpd3",
    sku: "MK-M18-FPD3",
    name: "M\xE1y khoan b\xFAa d\xF9ng pin 18V Milwaukee M18 FPD3 (Kh\xF4ng ch\u1ED5i than)",
    brand: "Milwaukee",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Khoan pin kh\xF4ng ch\u1ED5i than",
    powerSource: "pin",
    imageUrl: PUBLIC_IMAGES.cordlessDrill,
    visualKind: "drill",
    price: 429e4,
    originalPrice: 485e4,
    rating: 4.9,
    reviewCount: 142,
    warrantyMonths: 24,
    origin: "C\xF4ng ngh\u1EC7 M\u1EF9 \xB7 Ch\xEDnh h\xE3ng",
    inStock: true,
    statusLabel: "C\xF2n h\xE0ng \xB7 Giao nhanh 2h",
    colorName: "\u0110\u1ECF \u0110en Milwaukee",
    colorHex: "#DC2626",
    versionLabel: "Fuel Gen 4 \xB7 158Nm",
    featuredGroup: "may-khoan-pin",
    isDailyDeal: true,
    showcaseTag: "Milwaukee",
    shortSummary: "\u0110\u1ED9ng c\u01A1 kh\xF4ng ch\u1ED5i than 158 Nm, ch\u1ED1ng gi\u1EADt c\u1ED5 tay AutoStop an to\xE0n.",
    description: "D\xF2ng m\xE1y khoan b\xFAa d\xF9ng pin 18V th\u1EBF h\u1EC7 m\u1EDBi v\u1EDBi l\u1EF1c si\u1EBFt c\u1EF1c \u0111\u1EA1i 158 Nm, \u0111\u1EA7u k\u1EB9p kim lo\u1EA1i Auto-Lock 13mm si\xEAu ch\u1EAFc. Trang b\u1ECB c\u1EA3m bi\u1EBFn ch\u1ED1ng v\u1EB7n c\u1ED5 tay AutoStop t\u1EF1 ng\u1EAFt khi k\u1EB9t m\u0169i khoan, an to\xE0n cho c\u1EA3 th\u1EE3 chuy\xEAn nghi\u1EC7p l\u1EABn ng\u01B0\u1EDDi d\xF9ng t\u1EA1i nh\xE0.",
    highlights: {
      powerOrVoltage: "Pin 18V Brushless",
      performance: "158 Nm \xB7 2.100 v/p",
      weight: "1.5 kg (th\xE2n m\xE1y)"
    },
    specs: [
      { label: "\u0110i\u1EC7n th\u1EBF pin", value: "18V Li-Ion (M18 RedLithium)" },
      { label: "\u0110\u1ED9ng c\u01A1", value: "Kh\xF4ng ch\u1ED5i than (Brushless)" },
      { label: "L\u1EF1c si\u1EBFt t\u1ED1i \u0111a", value: "158 Nm (24 c\u1EA5p tr\u01B0\u1EE3t + b\xFAa)" },
      { label: "T\u1ED1c \u0111\u1ED9 kh\xF4ng t\u1EA3i", value: "0 - 500 / 0 - 2.100 v\xF2ng/ph\xFAt" },
      { label: "\u0110\u1EA7u k\u1EB9p m\u0169i khoan", value: "Kim lo\u1EA1i 13mm Auto-Lock" },
      { label: "B\u1EA3o h\xE0nh ch\xEDnh h\xE3ng", value: "24 th\xE1ng \u0111i\u1EC7n t\u1EED" }
    ],
    variants: [
      {
        id: "vl-drill-01-body",
        label: "Ch\u1EC9 th\xE2n m\xE1y (Ch\u01B0a g\u1ED3m pin, s\u1EA1c)",
        price: 429e4,
        originalPrice: 485e4,
        inStock: true,
        sku: "MK-M18-FPD3-BODY"
      },
      {
        id: "vl-drill-01-kit",
        label: "B\u1ED9 \u0111\u1EA7y \u0111\u1EE7: Th\xE2n m\xE1y + 2 Pin 5.0Ah + S\u1EA1c nhanh",
        price: 689e4,
        originalPrice: 765e4,
        inStock: true,
        sku: "MK-M18-FPD3-KIT"
      }
    ],
    recommendedFor: "Th\u1EE3 c\u01A1 kh\xED, l\u1EAFp \u0111\u1EB7t n\u1ED9i th\u1EA5t, khoan t\u01B0\u1EDDng g\u1EA1ch & s\u1EAFt d\xE0y"
  },
  {
    id: "vl-grinder-01",
    slug: "may-mai-goc-100mm-makita-ga4030r",
    sku: "MT-GA4030R",
    name: "M\xE1y m\xE0i g\xF3c 100mm Makita GA4030R (720W \xB7 Ch\u1ED1ng kh\u1EDFi \u0111\u1ED9ng l\u1EA1i)",
    brand: "Makita",
    categoryId: "dung-cu-dung-dien",
    subCategory: "M\xE1y m\xE0i g\xF3c",
    powerSource: "dien",
    imageUrl: PUBLIC_IMAGES.angleGrinder,
    visualKind: "grinder",
    price: 118e4,
    originalPrice: 135e4,
    rating: 4.8,
    reviewCount: 218,
    warrantyMonths: 12,
    origin: "Th\u01B0\u01A1ng hi\u1EC7u Nh\u1EADt B\u1EA3n",
    inStock: true,
    statusLabel: "B\xE1n ch\u1EA1y nh\u1EA5t",
    colorName: "Xanh Ng\u1ECDc Makita",
    colorHex: "#0D9488",
    versionLabel: "720W \xB7 C\xF4ng t\u1EAFc \u0111u\xF4i",
    featuredGroup: "may-mai",
    isDailyDeal: true,
    shortSummary: "Th\xE2n m\xE1y thu\xF4n g\u1ECDn c\u1EA7m m\u1ED9t tay v\u1EEBa v\u1EB7n, c\xF4ng t\u1EAFc \u0111u\xF4i an to\xE0n khi m\u1EA5t \u0111i\u1EC7n.",
    description: "Makita GA4030R s\u1EED d\u1EE5ng \u0111\u1ED9ng c\u01A1 720W b\u1EC1n b\u1EC9 v\u1EDBi l\u1EDBp c\xE1ch \u0111i\u1EC7n k\xE9p v\xE0 v\xF2ng bi ch\u1ED1ng b\u1EE5i tuy\u1EC7t \u0111\u1ED1i. T\xEDnh n\u0103ng ch\u1ED1ng kh\u1EDFi \u0111\u1ED9ng l\u1EA1i gi\xFAp m\xE1y kh\xF4ng t\u1EF1 ch\u1EA1y b\u1EA5t ng\u1EDD sau khi m\u1EA5t \u0111i\u1EC7n c\xF3 l\u1EA1i.",
    highlights: {
      powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 720W",
      performance: "11.000 v\xF2ng/ph\xFAt",
      weight: "1.7 kg"
    },
    specs: [
      { label: "C\xF4ng su\u1EA5t \u0111\u1ECBnh m\u1EE9c", value: "720W (220V - 50Hz)" },
      { label: "\u0110\u01B0\u1EDDng k\xEDnh \u0111\xE1 m\xE0i/c\u1EAFt", value: "100mm (L\u1ED7 tr\u1EE5c 16mm)" },
      { label: "T\u1ED1c \u0111\u1ED9 kh\xF4ng t\u1EA3i", value: "11.000 v\xF2ng/ph\xFAt" },
      { label: "T\xEDnh n\u0103ng an to\xE0n", value: "Ch\u1ED1ng kh\u1EDFi \u0111\u1ED9ng l\u1EA1i \xB7 V\xE0nh ch\u1EAFn th\xE9p" },
      { label: "B\u1EA3o h\xE0nh ch\xEDnh h\xE3ng", value: "12 th\xE1ng to\xE0n qu\u1ED1c" }
    ],
    variants: [
      {
        id: "vl-grinder-01-std",
        label: "Ti\xEAu chu\u1EA9n (M\xE1y + Tay c\u1EA7m ph\u1EE5 + C\u1EDD l\xEA m\u1EDF \u0111\xE1)",
        price: 118e4,
        originalPrice: 135e4,
        inStock: true,
        sku: "MT-GA4030R-STD"
      },
      {
        id: "vl-grinder-01-combo",
        label: "Combo k\xE8m 5 \u0111\xE1 c\u1EAFt s\u1EAFt & 2 \u0111\xE1 m\xE0i ch\xEDnh h\xE3ng",
        price: 129e4,
        originalPrice: 149e4,
        inStock: true,
        sku: "MT-GA4030R-CB"
      }
    ],
    recommendedFor: "C\u1EAFt s\u1EAFt h\u1ED9p, m\xE0i m\u1ED1i h\xE0n, s\u1EEDa ch\u1EEFa d\xE2n d\u1EE5ng v\xE0 c\u01A1 kh\xED"
  },
  {
    id: "vl-laser-01",
    slug: "may-can-bang-laser-12-tia-xanh-akuza-ak12d",
    sku: "AK-12D-PRO",
    name: "M\xE1y c\xE2n b\u1EB1ng Laser 12 tia xanh 3D Akuza AK-12D (T\u1EF1 c\xE2n b\u1EB1ng)",
    brand: "Akuza",
    categoryId: "may-can-bang-laser",
    subCategory: "M\xE1y laser tia xanh",
    powerSource: "pin",
    imageUrl: PUBLIC_IMAGES.laserLevel,
    visualKind: "laser",
    price: 165e4,
    originalPrice: 198e4,
    rating: 4.9,
    reviewCount: 95,
    warrantyMonths: 18,
    origin: "Ch\xEDnh h\xE3ng \xB7 B\u1EA3o h\xE0nh 18 th\xE1ng",
    inStock: true,
    statusLabel: "C\xF2n h\xE0ng \xB7 T\u1EB7ng ch\xE2n nh\xF4m",
    colorName: "Xanh L\xE1 \u0110en",
    colorHex: "#16A34A",
    versionLabel: "12 Tia Xanh 3D",
    featuredGroup: "may-laser",
    shortSummary: "Tia xanh si\xEAu s\xE1ng nh\xECn r\xF5 ban ng\xE0y, ph\u1EE7 360 \u0111\u1ED9 3 m\u1EB7t ph\u1EB3ng, c\xF3 \u0111i\u1EC1u khi\u1EC3n t\u1EEB xa.",
    description: "M\xE1y c\xE2n m\u1EF1c 12 tia xanh b\xF3ng LED Osram cho tia m\u1EA3nh, s\u1EAFc n\xE9t ngay c\u1EA3 khi l\xE0m vi\u1EC7c \u1EDF khu v\u1EF1c \xE1nh s\xE1ng m\u1EA1nh. T\u1EF1 \u0111\u1ED9ng c\xE2n b\u1EB1ng trong ph\u1EA1m vi nghi\xEAng 3 \u0111\u1ED9.",
    highlights: {
      powerOrVoltage: "Pin s\u1EA1c Li-Ion 4.800mAh",
      performance: "12 tia xanh \xB7 Xa 35m",
      weight: "1.1 kg"
    },
    specs: [
      { label: "S\u1ED1 l\u01B0\u1EE3ng tia", value: "12 tia xanh 3D (3 m\u1EB7t ph\u1EB3ng 360\xB0)" },
      { label: "\u0110\u1ED9 ch\xEDnh x\xE1c", value: "\xB1 1mm / 10m" },
      { label: "Ph\u1EA1m vi l\xE0m vi\u1EC7c", value: "Trong nh\xE0 35m \xB7 Ngo\xE0i tr\u1EDDi 25m" },
      { label: "Kh\xE1ng b\u1EE5i & n\u01B0\u1EDBc", value: "Chu\u1EA9n IP54 c\xF4ng tr\xECnh" }
    ],
    variants: [
      {
        id: "vl-laser-01-box",
        label: "H\u1ED9p \u0111\u1EA7y \u0111\u1EE7 2 Pin + \u0110\u1EBF n\xE2ng + \u0110i\u1EC1u khi\u1EC3n",
        price: 165e4,
        originalPrice: 198e4,
        inStock: true,
        sku: "AK-12D-BOX"
      },
      {
        id: "vl-laser-01-tripod",
        label: "B\u1ED9 \u0111\u1EA7y \u0111\u1EE7 + Ch\xE2n nh\xF4m 1.5m chuy\xEAn d\u1EE5ng",
        price: 189e4,
        originalPrice: 229e4,
        inStock: true,
        sku: "AK-12D-TRIPOD"
      }
    ],
    recommendedFor: "\u1ED0p l\xE1t g\u1EA1ch, \u0111\xF3ng tr\u1EA7n th\u1EA1ch cao, l\u1EAFp t\u1EE7 b\u1EBFp v\xE0 c\xE2n m\u1EF1c x\xE2y d\u1EF1ng"
  },
  {
    id: "vl-washer-01",
    slug: "may-rua-xe-cao-ap-dekton-dk-cwr2800f",
    sku: "DK-CWR2800F",
    name: "M\xE1y r\u1EEDa xe cao \xE1p Dekton DK-CWR2800F (2800W \xB7 Motor c\u1EA3m \u1EE9ng t\u1EEB)",
    brand: "Dekton",
    categoryId: "may-rua-ap-luc",
    subCategory: "M\xE1y r\u1EEDa xe cao \xE1p",
    powerSource: "dien",
    imageUrl: PUBLIC_IMAGES.pressureWasher,
    visualKind: "washer",
    price: 279e4,
    originalPrice: 315e4,
    rating: 4.8,
    reviewCount: 164,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Dekton",
    inStock: true,
    statusLabel: "C\xF2n h\xE0ng \xB7 Ch\u1EC9nh \xE1p l\u1EF1c",
    colorName: "Xanh D\u01B0\u01A1ng Dekton",
    colorHex: "#2563EB",
    versionLabel: "2800W \xB7 Ch\u1EC9nh \xC1p",
    featuredGroup: "may-rua-xe",
    isDailyDeal: true,
    shortSummary: "Motor d\xE2y \u0111\u1ED3ng 100% ch\u1EA1y c\u1EF1c \xEAm, ch\u1EC9nh \xE1p tr\xEAn th\xE2n m\xE1y r\u1EEDa c\u1EA3 \u0111i\u1EC1u h\xF2a l\u1EABn \xF4 t\xF4.",
    description: "M\xE1y x\u1ECBt r\u1EEDa \xE1p l\u1EF1c cao Dekton 2800W trang b\u1ECB \u0111\u1ED9ng c\u01A1 c\u1EA3m \u1EE9ng t\u1EEB l\xF5i \u0111\u1ED3ng nguy\xEAn ch\u1EA5t gi\xFAp ch\u1EA1y \xEAm, b\u1EC1n b\u1EC9. N\xFAm ch\u1EC9nh \xE1p l\u1EF1c t\u1EEB 30-150 Bar ti\u1EC7n l\u1EE3i.",
    highlights: {
      powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 2800W",
      performance: "\xC1p 150 Bar \xB7 12 l\xEDt/ph\xFAt",
      weight: "11.5 kg (c\xF3 b\xE1nh xe)"
    },
    specs: [
      { label: "C\xF4ng su\u1EA5t t\u1ED1i \u0111a", value: "2.800W (Motor c\u1EA3m \u1EE9ng t\u1EEB l\xF5i \u0111\u1ED3ng)" },
      { label: "\xC1p l\u1EF1c l\xE0m vi\u1EC7c", value: "30 - 150 Bar (C\xF3 n\xFAm ch\u1EC9nh \xE1p)" },
      { label: "L\u01B0u l\u01B0\u1EE3ng n\u01B0\u1EDBc", value: "12 l\xEDt / ph\xFAt" },
      { label: "D\xE2y \xE1p l\u1EF1c k\xE8m theo", value: "12 m\xE9t l\xF5i th\xE9p ch\u1ED1ng g\u1EADp" }
    ],
    variants: [
      {
        id: "vl-washer-01-12m",
        label: "B\u1ED9 chu\u1EA9n d\xE2y x\u1ECBt 12m + B\xECnh b\u1ECDt tuy\u1EBFt",
        price: 279e4,
        originalPrice: 315e4,
        inStock: true,
        sku: "DK-CWR2800F-12"
      },
      {
        id: "vl-washer-01-20m",
        label: "B\u1ED9 n\xE2ng c\u1EA5p d\xE2y 20m + Kh\u1EDBp n\u1ED1i nhanh \u0111\u1ED3ng",
        price: 305e4,
        originalPrice: 345e4,
        inStock: true,
        sku: "DK-CWR2800F-20"
      }
    ],
    recommendedFor: "R\u1EEDa \xF4 t\xF4 xe m\xE1y t\u1EA1i nh\xE0, v\u1EC7 sinh s\xE2n v\u01B0\u1EDDn, r\u1EEDa \u0111i\u1EC1u h\xF2a"
  },
  {
    id: "vl-hand-01",
    slug: "bo-tuyp-sua-chua-da-nang-108-chi-tiet-total",
    sku: "TT-THT141108",
    name: "B\u1ED9 tu\xFDp & \u0111\u1EA7u v\u1EB7n c\u01A1 kh\xED 108 chi ti\u1EBFt th\xE9p Cr-V Total THT141108",
    brand: "Total",
    categoryId: "dung-cu-cam-tay",
    subCategory: "B\u1ED9 tu\xFDp c\u1EDD l\xEA",
    powerSource: "thucong",
    imageUrl: PUBLIC_IMAGES.handToolSet,
    visualKind: "handtools",
    price: 139e4,
    originalPrice: 159e4,
    rating: 4.9,
    reviewCount: 312,
    warrantyMonths: 12,
    origin: "Th\xE9p Chrome Vanadium 50BV30",
    inStock: true,
    statusLabel: "C\xF2n h\xE0ng \xB7 C\xF3 h\u1ED9p g\u1ECDn g\xE0ng",
    colorName: "Xanh Ng\u1ECDc \u0110en",
    colorHex: "#0F766E",
    versionLabel: "108 Chi Ti\u1EBFt Cr-V",
    featuredGroup: "do-nghe",
    showcaseTag: "B\u1ED9 tu\xFDp c\u1EDD l\xEA",
    shortSummary: '\u0110\u1EA7y \u0111\u1EE7 \u0111\u1EA7u kh\u1EA9u 1/4" & 1/2" t\u1EEB 4mm \u0111\u1EBFn 32mm, c\u1EA7n xi\u1EBFt \u0111\u1EA3o chi\u1EC1u b\u1ECDc cao su \xEAm tay.',
    description: "B\u1ED9 d\u1EE5ng c\u1EE5 s\u1EEDa ch\u1EEFa to\xE0n di\u1EC7n 108 m\xF3n l\xE0m t\u1EEB h\u1EE3p kim th\xE9p Chrome Vanadium m\u1EA1 m\u1EDD ch\u1ED1ng g\u1EC9 s\xE9t. M\u1ED7i chi ti\u1EBFt c\xF3 r\xE3nh c\u1ED1 \u0111\u1ECBnh d\u1EADp n\u1ED5i k\xEDch th\u01B0\u1EDBc r\xF5 r\xE0ng.",
    highlights: {
      powerOrVoltage: "D\u1EE5ng c\u1EE5 c\u01A1 kh\xED Cr-V",
      performance: '108 chi ti\u1EBFt \xB7 1/4" & 1/2"',
      weight: "6.2 kg (c\u1EA3 h\u1ED9p)"
    },
    specs: [
      { label: "Ch\u1EA5t li\u1EC7u", value: "Th\xE9p h\u1EE3p kim Chrome Vanadium (Cr-V 50BV30)" },
      { label: "S\u1ED1 l\u01B0\u1EE3ng chi ti\u1EBFt", value: "108 m\xF3n ti\xEAu chu\u1EA9n h\u1EC7 m\xE9t" },
      { label: "C\u1EA7n t\u1EF1 \u0111\u1ED9ng", value: '2 c\u1EA7n xi\u1EBFt 72 r\u0103ng (1/4" v\xE0 1/2")' }
    ],
    variants: [
      {
        id: "vl-hand-01-108",
        label: "H\u1ED9p ti\xEAu chu\u1EA9n 108 chi ti\u1EBFt",
        price: 139e4,
        originalPrice: 159e4,
        inStock: true,
        sku: "TT-THT141108"
      }
    ],
    recommendedFor: "S\u1EEDa ch\u1EEFa xe m\xE1y, \xF4 t\xF4, b\u1EA3o tr\xEC m\xE1y m\xF3c v\xE0 t\u1EE7 \u0111\u1ED3 ngh\u1EC1 gia \u0111\xECnh"
  },
  {
    id: "vl-drill-02",
    slug: "may-khoan-dong-luc-gia-dinh-bosch-gsb-16-re",
    sku: "BS-GSB16RE",
    name: "M\xE1y khoan \u0111\u1ED9ng l\u1EF1c d\xF9ng \u0111i\u1EC7n Bosch GSB 16 RE (750W \xB7 H\u1ED9p valy)",
    brand: "Bosch",
    categoryId: "dung-cu-dung-dien",
    subCategory: "Khoan \u0111\u1ED9ng l\u1EF1c",
    powerSource: "dien",
    visualKind: "drill",
    price: 159e4,
    originalPrice: 182e4,
    rating: 4.8,
    reviewCount: 287,
    warrantyMonths: 12,
    origin: "Th\u01B0\u01A1ng hi\u1EC7u \u0110\u1EE9c \xB7 Ch\xEDnh h\xE3ng",
    inStock: true,
    statusLabel: "C\xF2n h\xE0ng \xB7 K\xE8m 100 ph\u1EE5 ki\u1EC7n",
    shortSummary: "Nh\u1EB9 ch\u1EC9 1.8 kg, c\xF3 n\xFAt kh\xF3a c\xF2 ch\u1EA1y li\xEAn t\u1EE5c v\xE0 \u0111i\u1EC1u ch\u1EC9nh t\u1ED1c \u0111\u1ED9 d\u1EC5 thao t\xE1c.",
    description: "Bosch GSB 16 RE l\xE0 m\u1EABu m\xE1y khoan \u0111i\u1EC7n qu\u1ED1c d\xE2n d\xE0nh cho gia \u0111\xECnh v\xE0 th\u1EE3 l\u1EAFp \u0111\u1EB7t \u0111i\u1EC7n n\u01B0\u1EDBc. C\xF4ng su\u1EA5t 750W kh\u1ECFe kho\u1EAFn nh\u01B0ng th\xE2n m\xE1y c\u1EF1c nh\u1EB9.",
    highlights: {
      powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 750W",
      performance: "3.250 v/p \xB7 \u0110\u1EADp 48.500 l/p",
      weight: "1.8 kg"
    },
    specs: [
      { label: "C\xF4ng su\u1EA5t \u0111\u1EA7u v\xE0o", value: "750W" },
      { label: "T\u1ED1c \u0111\u1ED9 kh\xF4ng t\u1EA3i", value: "0 - 3.250 v\xF2ng/ph\xFAt (\u0110\u1EA3o chi\u1EC1u)" },
      { label: "\u0110\u1EA7u c\u1EB7p m\u0169i khoan", value: "13mm b\u1EB1ng th\xE9p c\xF3 kh\xF3a v\u1EB7n" },
      { label: "B\u1EA3o h\xE0nh", value: "12 th\xE1ng ch\xEDnh h\xE3ng Bosch" }
    ],
    variants: [
      {
        id: "vl-drill-02-std",
        label: "Ch\u1EC9 m\xE1y + H\u1ED9p gi\u1EA5y",
        price: 159e4,
        originalPrice: 182e4,
        inStock: true,
        sku: "BS-GSB16RE-STD"
      },
      {
        id: "vl-drill-02-set100",
        label: "Valy Bosch k\xE8m b\u1ED9 100 chi ti\u1EBFt m\u0169i khoan & k\xECm b\xFAa",
        price: 209e4,
        originalPrice: 239e4,
        inStock: true,
        sku: "BS-GSB16RE-SET100"
      }
    ],
    recommendedFor: "Gia \u0111\xECnh t\u1EF1 s\u1EEDa ch\u1EEFa, khoan t\u01B0\u1EDDng treo \u0111\u1ED3, th\u1EE3 \u0111i\u1EC7n n\u01B0\u1EDBc d\xE2n d\u1EE5ng"
  },
  {
    id: "vl-drill-03",
    slug: "may-khoan-van-vit-pin-12v-nho-gon-dewalt-dcd706",
    sku: "DW-DCD706",
    name: "M\xE1y khoan v\u1EB7n v\xEDt d\xF9ng pin 12V DeWalt DCD706 (Nh\u1ECF g\u1ECDn 1.0 kg)",
    brand: "DeWalt",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Khoan pin kh\xF4ng ch\u1ED5i than",
    powerSource: "pin",
    visualKind: "drill",
    price: 235e4,
    originalPrice: 265e4,
    rating: 4.9,
    reviewCount: 74,
    warrantyMonths: 36,
    origin: "Ch\xEDnh h\xE3ng DeWalt \xB7 B\u1EA3o h\xE0nh 3 n\u0103m",
    inStock: true,
    statusLabel: "B\u1EA3o h\xE0nh 36 th\xE1ng",
    colorName: "V\xE0ng \u0110en DeWalt",
    colorHex: "#EAB308",
    versionLabel: "12V Max \xB7 Si\xEAu G\u1ECDn",
    featuredGroup: "may-khoan-pin",
    showcaseTag: "DeWalt",
    shortSummary: "Si\xEAu nh\u1ECF g\u1ECDn d\xE0i ch\u1EC9 168mm, nh\u1EB9 tay kh\xF4ng m\u1ECFi khi v\u1EB7n v\xEDt tr\xEAn cao.",
    description: "M\xE1y khoan pin 12V nh\u1EB9 nh\xE0ng, d\u1EC5 \u0111i\u1EC1u khi\u1EC3n, kh\xF4ng n\u1EB7ng c\u1ED5 tay. C\xF3 ch\u1EBF \u0111\u1ED9 b\xFAa nh\u1EB9 khoan t\u01B0\u1EDDng g\u1EA1ch v\xE0 \u0111\xE8n LED soi s\xE1ng g\xF3c t\u1ED1i.",
    highlights: {
      powerOrVoltage: "Pin 12V Brushless",
      performance: "57.5 Nm \xB7 1.500 v/p",
      weight: "1.0 kg"
    },
    specs: [
      { label: "\u0110i\u1EC7n th\u1EBF pin", value: "12V Max XR Li-Ion" },
      { label: "L\u1EF1c si\u1EBFt", value: "57.5 Nm (15 c\u1EA5p tr\u01B0\u1EE3t v\u1EB7n v\xEDt)" },
      { label: "B\u1EA3o h\xE0nh ch\xEDnh h\xE3ng", value: "36 th\xE1ng (3 n\u0103m)" }
    ],
    variants: [
      {
        id: "vl-drill-03-body",
        label: "Ch\u1EC9 th\xE2n m\xE1y (D\xE0nh cho ng\u01B0\u1EDDi \u0111\xE3 c\xF3 pin 12V)",
        price: 235e4,
        originalPrice: 265e4,
        inStock: true,
        sku: "DW-DCD706-N"
      },
      {
        id: "vl-drill-03-kit",
        label: "Full b\u1ED9: M\xE1y + 2 Pin 12V 2.0Ah + S\u1EA1c + Valy",
        price: 349e4,
        originalPrice: 389e4,
        inStock: true,
        sku: "DW-DCD706D2"
      }
    ],
    recommendedFor: "Ng\u01B0\u1EDDi l\u1EDBn tu\u1ED5i, th\u1EE3 l\u1EAFp r\xE1p t\u1EE7 g\u1ED7, s\u1EEDa ch\u1EEFa \u0111\u1ED3 \u0111i\u1EC7n t\u1EED & n\u1ED9i th\u1EA5t"
  },
  {
    id: "vl-hukan-01",
    slug: "may-siet-bu-long-pin-21v-hukan-hk-iw550",
    sku: "HK-IW550",
    name: "M\xE1y si\u1EBFt bu l\xF4ng d\xF9ng pin 21V Hukan G2-IW550N (L\u1EF1c si\u1EBFt 550 Nm)",
    brand: "Hukan",
    categoryId: "dung-cu-dung-pin",
    subCategory: "Khoan pin kh\xF4ng ch\u1ED5i than",
    powerSource: "pin",
    visualKind: "drill",
    price: 185e4,
    originalPrice: 215e4,
    rating: 4.8,
    reviewCount: 129,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Hukan",
    inStock: true,
    statusLabel: "T\u1EB7ng k\xE8m 2 Pin 4.0Ah",
    colorName: "V\xE0ng Cam Hukan",
    colorHex: "#D97706",
    versionLabel: "G2-IW550N \xB7 550Nm",
    featuredGroup: "may-siet-bulong",
    showcaseTag: "Hukan",
    shortSummary: '\u0110\u1EA7u kh\u1EA9u 1/2" \u0111a n\u0103ng m\u1EDF \u1ED1c xe m\xE1y, \xF4 t\xF4 v\xE0 b\u1EAFn t\xF4n x\xE0 g\u1ED3 c\u1EF1c kh\u1ECFe.',
    description: "D\xF2ng m\xE1y si\u1EBFt bu l\xF4ng pin 21V ch\xE2n pin ph\u1ED5 th\xF4ng Makita ti\u1EC7n l\u1EE3i, trang b\u1ECB \u0111\u1ED9ng c\u01A1 kh\xF4ng ch\u1ED5i than l\xF5i \u0111\u1ED3ng, t\u1EF1 \u0111\u1ED9ng d\u1EEBng khi th\xE1o \u1ED1c ng\u01B0\u1EE3c chi\u1EC1u.",
    highlights: {
      powerOrVoltage: "Pin 21V Brushless",
      performance: '550 Nm \xB7 \u0110\u1EA7u 1/2"',
      weight: "1.6 kg"
    },
    specs: [
      { label: "L\u1EF1c si\u1EBFt c\u1EF1c \u0111\u1EA1i", value: "550 Nm (3 c\u1EA5p ch\u1EC9nh l\u1EF1c)" },
      { label: "Ch\xE2n pin", value: "Ph\u1ED5 th\xF4ng M21" },
      { label: "B\u1EA3o h\xE0nh", value: "12 th\xE1ng ch\xEDnh h\xE3ng Hukan" }
    ],
    variants: [
      {
        id: "vl-hukan-01-kit",
        label: "Full b\u1ED9: Th\xE2n m\xE1y + 2 Pin 4.0Ah + S\u1EA1c + H\u1ED9p nh\u1EF1a",
        price: 185e4,
        originalPrice: 215e4,
        inStock: true,
        sku: "HK-IW550-KIT"
      }
    ],
    recommendedFor: "Ti\u1EC7m s\u1EEDa xe m\xE1y, th\xE1o l\u1EAFp gi\xE0n gi\xE1o, b\u1EAFn v\xEDt g\u1ED7 v\xE0 m\xE1i t\xF4n"
  },
  {
    id: "vl-dck-01",
    slug: "may-mai-goc-cong-tac-truot-dck-ksm03-100a",
    sku: "DCK-KSM03-100",
    name: "M\xE1y m\xE0i g\xF3c 100mm DCK KSM03-100A (850W \xB7 B\u1EC1n b\u1EC9 c\xF4ng tr\xECnh)",
    brand: "DCK",
    categoryId: "dung-cu-dung-dien",
    subCategory: "M\xE1y m\xE0i g\xF3c",
    powerSource: "dien",
    visualKind: "grinder",
    price: 79e4,
    originalPrice: 92e4,
    rating: 4.8,
    reviewCount: 98,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng DCK",
    inStock: true,
    statusLabel: "Gi\xE1 t\u1ED1t cho th\u1EE3",
    shortSummary: "C\xF4ng su\u1EA5t 850W ch\u1ECBu t\u1EA3i cao, l\u01B0\u1EDBi l\u1ECDc b\u1EE5i th\xE1o r\u1EDDi d\u1EC5 v\u1EC7 sinh b\u1EA3o d\u01B0\u1EE1ng.",
    description: "M\xE1y m\xE0i DCK 100mm chuy\xEAn d\xF9ng c\u1EAFt g\u1EA1ch, c\u1EAFt s\u1EAFt v\xE0 \u0111\xE1nh r\u1EC9 c\xF4ng tr\xECnh li\xEAn t\u1EE5c. \u0110\u1EA7u m\xE1y h\u1EE3p kim nh\xF4m t\u1EA3n nhi\u1EC7t nhanh.",
    highlights: {
      powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 850W",
      performance: "13.000 v\xF2ng/ph\xFAt",
      weight: "1.6 kg"
    },
    specs: [
      { label: "C\xF4ng su\u1EA5t", value: "850W" },
      { label: "\u0110\u01B0\u1EDDng k\xEDnh \u0111\u0129a", value: "100mm" },
      { label: "T\u1ED1c \u0111\u1ED9 kh\xF4ng t\u1EA3i", value: "13.000 v\xF2ng/ph\xFAt" }
    ],
    variants: [
      {
        id: "vl-dck-01-std",
        label: "B\u1ED9 chu\u1EA9n m\xE1y + V\xE0nh b\u1EA3o v\u1EC7 + Ch\xECa m\u1EDF",
        price: 79e4,
        originalPrice: 92e4,
        inStock: true,
        sku: "DCK-KSM03-100"
      }
    ],
    recommendedFor: "Th\u1EE3 c\u01A1 kh\xED, th\u1EE3 x\xE2y c\u1EAFt g\u1EA1ch men, c\u1EAFt s\u1EAFt h\u1ED9p c\xF4ng tr\xECnh"
  },
  {
    id: "vl-welder-01",
    slug: "may-han-que-inverter-jasic-zx7-200e",
    sku: "JS-ZX7-200E",
    name: "M\xE1y h\xE0n que \u0111i\u1EC7n t\u1EED Inverter Jasic ZX7-200E (H\xE0n que 2.5 - 3.2mm)",
    brand: "Jasic",
    categoryId: "may-han-phu-kien",
    subCategory: "M\xE1y h\xE0n que",
    powerSource: "dien",
    visualKind: "welder",
    price: 215e4,
    originalPrice: 245e4,
    rating: 4.9,
    reviewCount: 194,
    warrantyMonths: 18,
    origin: "Ch\xEDnh h\xE3ng Jasic",
    inStock: true,
    statusLabel: "C\xF2n h\xE0ng \xB7 K\xE8m k\xECm h\xE0n 3m",
    colorName: "Cam Jasic",
    colorHex: "#EA580C",
    versionLabel: "ZX7-200E \xB7 LED S\u1ED1",
    featuredGroup: "may-han",
    showcaseTag: "M\xE1y h\xE0n Que",
    shortSummary: "M\u1ED3i h\u1ED3 quang c\u1EF1c nh\u1EA1y, \u0111\u1ED3ng h\u1ED3 LED hi\u1EC3n th\u1ECB d\xF2ng h\xE0n l\u1EDBn d\u1EC5 nh\xECn cho th\u1EE3 l\u1EDBn tu\u1ED5i.",
    description: "M\xE1y h\xE0n mini c\xF4ng ngh\u1EC7 IGBT ti\u1EBFt ki\u1EC7m \u0111i\u1EC7n, d\xF2ng h\xE0n \u1ED5n \u0111\u1ECBnh \xEAm d\u1ECBu \xEDt b\u1EAFn tia l\u1EEDa. M\xE0n h\xECnh s\u1ED1 LED c\u1EE1 l\u1EDBn hi\u1EC3n th\u1ECB r\xF5 r\xE0ng t\u1EEBng Ampe.",
    highlights: {
      powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 20-200A",
      performance: "Que 1.6 - 3.2mm li\xEAn t\u1EE5c",
      weight: "4.2 kg"
    },
    specs: [
      { label: "D\xF2ng h\xE0n \u0111i\u1EC1u ch\u1EC9nh", value: "20 - 200 Ampe (Hi\u1EC3n th\u1ECB s\u1ED1 LED)" },
      { label: "C\u1EE1 que h\xE0n ph\xF9 h\u1EE3p", value: "1.6mm - 3.2mm" },
      { label: "Ph\u1EE5 ki\u1EC7n \u0111i k\xE8m", value: "K\xECm h\xE0n 3m + K\u1EB9p mass 2m" }
    ],
    variants: [
      {
        id: "vl-welder-01-std",
        label: "M\xE1y + B\u1ED9 d\xE2y k\xECm h\xE0n 3m & K\u1EB9p mass",
        price: 215e4,
        originalPrice: 245e4,
        inStock: true,
        sku: "JS-ZX7-200E"
      },
      {
        id: "vl-welder-01-mask",
        label: "B\u1ED9 m\xE1y + M\u1EB7t n\u1EA1 h\xE0n \u0111i\u1EC7n t\u1EED t\u1EF1 t\u1ED1i an to\xE0n m\u1EAFt",
        price: 242e4,
        originalPrice: 279e4,
        inStock: true,
        sku: "JS-ZX7-200E-PRO"
      }
    ],
    recommendedFor: "H\xE0n c\u1EEDa s\u1EAFt, m\xE1i t\xF4n, khung k\u1EC7 v\xE0 s\u1EEDa ch\u1EEFa c\u01A1 kh\xED t\u1EA1i nh\xE0"
  },
  {
    id: "vl-comp-01",
    slug: "may-nen-khi-khong-dau-giam-am-30l-dekton-dk-ac3930",
    sku: "DK-AC3930",
    name: "M\xE1y n\xE9n kh\xED kh\xF4ng d\u1EA7u gi\u1EA3m \xE2m 30 l\xEDt Dekton DK-AC3930 (N\u1EA1p nhanh 45s)",
    brand: "Dekton",
    categoryId: "dung-cu-khi-nen",
    subCategory: "M\xE1y n\xE9n kh\xED",
    powerSource: "khinen",
    visualKind: "compressor",
    price: 245e4,
    originalPrice: 28e5,
    rating: 4.8,
    reviewCount: 89,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Dekton",
    inStock: true,
    statusLabel: "C\xF2n h\xE0ng \xB7 Ch\u1EA1y c\u1EF1c \xEAm",
    colorName: "Xanh D\u01B0\u01A1ng Dekton",
    colorHex: "#2563EB",
    versionLabel: "30 L\xEDt \xB7 Gi\u1EA3m \xC2m",
    featuredGroup: "may-nen-khi",
    shortSummary: "\u0110\u1ED9 \u1ED3n th\u1EA5p ch\u1EC9 65 dB d\xF9ng t\u1ED1t trong khu d\xE2n c\u01B0, kh\xED n\xE9n s\u1EA1ch kh\xF4ng l\u1EABn d\u1EA7u.",
    description: "M\xE1y n\xE9n kh\xED kh\xF4ng d\u1EA7u 2HP b\xECnh ch\u1EE9a 30 l\xEDt n\u1EA1p \u0111\u1EA7y h\u01A1i trong 45 gi\xE2y. R\u1EA5t \xEAm \xE1i kh\xF4ng g\xE2y \u1ED3n \xE0o h\xE0ng x\xF3m.",
    highlights: {
      powerOrVoltage: "\u0110i\u1EC7n 220V \xB7 1.500W",
      performance: "B\xECnh 30L \xB7 \xC1p 8 Bar",
      weight: "21 kg"
    },
    specs: [
      { label: "C\xF4ng su\u1EA5t motor", value: "2.0 HP (1.500W d\xE2y \u0111\u1ED3ng)" },
      { label: "Dung t\xEDch b\xECnh ch\u1EE9a", value: "30 L\xEDt" },
      { label: "\xC1p su\u1EA5t n\xE9n t\u1ED1i \u0111a", value: "8 kg/cm\xB2 (T\u1EF1 ng\u1EAFt khi \u0111\u1EE7 \xE1p)" }
    ],
    variants: [
      {
        id: "vl-comp-01-std",
        label: "Ch\u1EC9 m\xE1y n\xE9n kh\xED 30L",
        price: 245e4,
        originalPrice: 28e5,
        inStock: true,
        sku: "DK-AC3930"
      },
      {
        id: "vl-comp-01-kit",
        label: "Combo k\xE8m D\xE2y h\u01A1i xo\u1EAFn 9m + S\xFAng x\xEC kh\xF4 & B\u01A1m l\u1ED1p",
        price: 272e4,
        originalPrice: 312e4,
        inStock: true,
        sku: "DK-AC3930-KIT"
      }
    ],
    recommendedFor: "B\u01A1m l\u1ED1p, x\xEC b\u1EE5i, b\u1EAFn \u0111inh g\u1ED7, phun s\u01A1n gia \u0111\xECnh v\xE0 x\u01B0\u1EDFng nh\u1ECF"
  },
  {
    id: "vl-gen-01",
    slug: "may-phat-dien-inverter-chong-on-total-tp120001",
    sku: "TT-TP120001",
    name: "M\xE1y ph\xE1t \u0111i\u1EC7n Inverter ch\u1EA1y x\u0103ng ch\u1ED1ng \u1ED3n 2.2KW Total TP120001",
    brand: "Total",
    categoryId: "may-phat-dien",
    subCategory: "M\xE1y ph\xE1t \u0111i\u1EC7n",
    powerSource: "dien",
    visualKind: "generator",
    price: 789e4,
    originalPrice: 865e4,
    rating: 4.8,
    reviewCount: 42,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Total",
    inStock: true,
    statusLabel: "Si\xEAu \xEAm 58 dB \xB7 Ti\u1EBFt ki\u1EC7m x\u0103ng",
    shortSummary: "D\xF2ng \u0111i\u1EC7n sin chu\u1EA9n an to\xE0n cho tivi, t\u1EE7 l\u1EA1nh, qu\u1EA1t v\xE0 m\xE1y t\xEDnh khi c\xFAp \u0111i\u1EC7n.",
    description: "M\xE1y ph\xE1t \u0111i\u1EC7n x\xE1ch tay c\xF4ng ngh\u1EC7 Inverter xu\u1EA5t d\xF2ng \u0111i\u1EC7n s\xF3ng sin tinh khi\u1EBFt, kh\xF4ng l\xE0m h\u1ECFng thi\u1EBFt b\u1ECB \u0111i\u1EC7n t\u1EED nh\u1EA1y c\u1EA3m trong gia \u0111\xECnh. Thi\u1EBFt k\u1EBF v\u1ECF c\xE1ch \xE2m c\u1EF1c \xEAm.",
    highlights: {
      powerOrVoltage: "X\u0103ng \xB7 2.200W Sin chu\u1EA9n",
      performance: "Ch\u1EA1y 6-8h / b\xECnh 4L",
      weight: "21.5 kg (c\xF3 tay x\xE1ch)"
    },
    specs: [
      { label: "C\xF4ng su\u1EA5t c\u1EF1c \u0111\u1EA1i", value: "2.200W (Li\xEAn t\u1EE5c 1.800W)" },
      { label: "Ch\u1EA5t l\u01B0\u1EE3ng d\xF2ng \u0111i\u1EC7n", value: "S\xF3ng Sin chu\u1EA9n Inverter 220V - 50Hz" },
      { label: "\u0110\u1ED9 \u1ED3n c\xE1ch 7m", value: "58 dB (\xCAm \xE1i trong khu d\xE2n c\u01B0)" }
    ],
    variants: [
      {
        id: "vl-gen-01-std",
        label: "M\xE1y nguy\xEAn th\xF9ng k\xE8m ph\u1EC5u ch\xE2m nh\u1EDBt & \u0111\u1EA7u t\u1EA9u s\u1EA1c",
        price: 789e4,
        originalPrice: 865e4,
        inStock: true,
        sku: "TT-TP120001"
      }
    ],
    recommendedFor: "D\u1EF1 ph\xF2ng m\u1EA5t \u0111i\u1EC7n gia \u0111\xECnh, d\xE3 ngo\u1EA1i, xe b\xE1n h\xE0ng l\u01B0u \u0111\u1ED9ng"
  },
  {
    id: "vl-measure-02",
    slug: "thuoc-do-khoang-cach-laser-bosch-glm-50-23g",
    sku: "BS-GLM50-23G",
    name: "Th\u01B0\u1EDBc \u0111o kho\u1EA3ng c\xE1ch Laser tia xanh Bosch GLM 50-23 G (Ph\u1EA1m vi 50m)",
    brand: "Bosch",
    categoryId: "thiet-bi-kiem-tra-do-luong",
    subCategory: "Th\u01B0\u1EDBc \u0111o laser",
    powerSource: "pin",
    visualKind: "laser",
    price: 369e4,
    originalPrice: 41e5,
    rating: 4.9,
    reviewCount: 51,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Bosch",
    inStock: true,
    statusLabel: "C\xF2n h\xE0ng \xB7 Tia xanh ngo\xE0i tr\u1EDDi",
    shortSummary: "M\xE0n h\xECnh ch\u1EEF s\u1ED1 c\u1EE1 l\u1EDBn c\xF3 \u0111\xE8n n\u1EC1n, b\u1EA5m 1 n\xFAt \u0111o d\xE0i, di\u1EC7n t\xEDch & th\u1EC3 t\xEDch ph\xF2ng.",
    description: "Th\u01B0\u1EDBc laser tia xanh gi\xFAp \u0111o k\xEDch th\u01B0\u1EDBc ph\xF2ng, t\xEDnh di\u1EC7n t\xEDch s\u01A1n t\u01B0\u1EDDng hay l\xE1t g\u1EA1ch ch\u1EC9 trong 1 gi\xE2y.",
    highlights: {
      powerOrVoltage: "2 Pin AA ti\u1EC7n thay th\u1EBF",
      performance: "\u0110o xa 50m \xB7 Sai s\u1ED1 1.5mm",
      weight: "0.2 kg"
    },
    specs: [
      { label: "Ph\u1EA1m vi \u0111o", value: "0.05 - 50 m\xE9t (Tia Laser xanh)" },
      { label: "\u0110\u1ED9 ch\xEDnh x\xE1c", value: "\xB1 1.5 mm" },
      { label: "Kh\xE1ng b\u1EE5i & n\u01B0\u1EDBc", value: "IP65 ch\u1ED1ng r\u01A1i 1.5m" }
    ],
    variants: [
      {
        id: "vl-measure-02-std",
        label: "B\u1ED9 m\xE1y + T\xFAi \u0111\u1EF1ng + 2 Pin AA",
        price: 369e4,
        originalPrice: 41e5,
        inStock: true,
        sku: "BS-GLM50-23G"
      }
    ],
    recommendedFor: "K\u1EF9 s\u01B0 gi\xE1m s\xE1t, th\u1EE3 l\xE0m r\xE8m/t\u1EE7 b\u1EBFp, \u0111o \u0111\u1EA1c b\u1EA5t \u0111\u1ED9ng s\u1EA3n & x\xE2y d\u1EF1ng"
  },
  {
    id: "vl-ladder-01",
    slug: "thang-nhom-rut-doi-chu-a-nikawa-nk-44ai-pri",
    sku: "NK-44AI-PRI",
    name: "Thang nh\xF4m r\xFAt \u0111\xF4i ch\u1EEF A Nikawa NK-44AI-PRI (Cao 4.4m \xB7 Kh\xF3a an to\xE0n)",
    brand: "Nikawa",
    categoryId: "thang",
    subCategory: "Thang nh\xF4m r\xFAt",
    powerSource: "thucong",
    visualKind: "ladder",
    price: 345e4,
    originalPrice: 389e4,
    rating: 4.9,
    reviewCount: 112,
    warrantyMonths: 24,
    origin: "C\xF4ng ngh\u1EC7 Nh\u1EADt B\u1EA3n \xB7 Chu\u1EA9n EN131",
    inStock: true,
    statusLabel: "T\u1EA3i tr\u1ECDng 150kg \xB7 Chu\u1EA9n EN131",
    colorName: "B\u1EA1c Nh\xF4m T6063",
    colorHex: "#64748B",
    versionLabel: "Ch\u1EEF A 4.4m / 5.6m",
    featuredGroup: "thang-nhom",
    showcaseTag: "\u0110o l\u01B0\u1EDDng & Thang",
    shortSummary: "Nh\xF4m T6063 d\xE0y 1.5mm, ch\xE2n \u0111\u1EBF cao su ch\u1ED1ng tr\u01B0\u1EE3t c\u1EF1c b\xE1m s\xE0n, thu g\u1ECDn b\u1ECF c\u1ED1p xe.",
    description: "Thi\u1EBFt k\u1EBF \u1ED1ng nh\xF4m l\u1ED3ng gh\xE9p d\xE0y d\u1EB7n \u0111\u1EA1t chu\u1EA9n an to\xE0n ch\xE2u \xC2u EN131, kh\xF4ng rung l\u1EAFc khi leo cao.",
    highlights: {
      powerOrVoltage: "Nh\xF4m T6063 d\xE0y 1.5mm",
      performance: "Ch\u1EEF A 2.2m \xB7 Du\u1ED7i 4.4m",
      weight: "15.8 kg \xB7 T\u1EA3i 150 kg"
    },
    specs: [
      { label: "Chi\u1EC1u cao ch\u1EEF A", value: "2.2 m\xE9t" },
      { label: "Chi\u1EC1u cao du\u1ED7i th\u1EB3ng", value: "4.4 m\xE9t" },
      { label: "T\u1EA3i tr\u1ECDng t\u1ED1i \u0111a", value: "150 kg (Ti\xEAu chu\u1EA9n EN131)" }
    ],
    variants: [
      {
        id: "vl-ladder-01-44",
        label: "M\u1EABu 4.4m (Ch\u1EEF A 2.2m)",
        price: 345e4,
        originalPrice: 389e4,
        inStock: true,
        sku: "NK-44AI-PRI"
      },
      {
        id: "vl-ladder-01-56",
        label: "M\u1EABu 5.6m (Ch\u1EEF A 2.8m)",
        price: 419e4,
        originalPrice: 465e4,
        inStock: true,
        sku: "NK-56AI-PRI"
      }
    ],
    recommendedFor: "Thay b\xF3ng \u0111\xE8n, t\u1EC9a c\xE2y, v\u1EC7 sinh tr\u1EA7n nh\xE0 v\xE0 th\u1EE3 l\u1EAFp \u0111\u1EB7t camera/\u0111i\u1EC7n l\u1EA1nh"
  },
  {
    id: "vl-safety-01",
    slug: "bo-bao-ho-lao-dong-chuyen-nghiep-milwaukee-4-mon",
    sku: "MW-SAFE-4PC",
    name: "Combo B\u1EA3o h\u1ED9 lao \u0111\u1ED9ng 4 m\xF3n Milwaukee (M\u0169 + K\xEDnh + G\u0103ng ch\u1ED1ng c\u1EAFt + Ch\u1EE5p tai)",
    brand: "Milwaukee",
    categoryId: "bao-ho-lao-dong",
    subCategory: "B\u1EA3o h\u1ED9 c\xE1 nh\xE2n",
    powerSource: "thucong",
    visualKind: "safety",
    price: 78e4,
    originalPrice: 95e4,
    rating: 4.9,
    reviewCount: 84,
    warrantyMonths: 12,
    origin: "Ch\xEDnh h\xE3ng Milwaukee",
    inStock: true,
    statusLabel: "\u0110\u1EA1t chu\u1EA9n an to\xE0n ANSI",
    colorName: "\u0110\u1ECF \u0110en Milwaukee",
    colorHex: "#DC2626",
    versionLabel: "Combo 4 M\xF3n ANSI",
    featuredGroup: "bao-ho-lao-dong",
    shortSummary: "K\xEDnh ch\u1ED1ng \u0111\u1ECDng s\u01B0\u01A1ng tia l\u1EEDa, g\u0103ng tay c\u1EA5p \u0111\u1ED9 ch\u1ED1ng c\u1EAFt 3 \xF4m tay d\u1EC5 c\u1EA7m n\u1EAFm.",
    description: "B\u1ED9 trang b\u1ECB b\u1EA3o h\u1ED9 thi\u1EBFt y\u1EBFu khi v\u1EADn h\xE0nh m\xE1y m\xE0i, m\xE1y c\u1EAFt, m\xE1y khoan b\xEA t\xF4ng. K\xEDnh trong su\u1ED1t kh\xF4ng g\xE2y m\u1ECFi m\u1EAFt cho ng\u01B0\u1EDDi trung ni\xEAn.",
    highlights: {
      powerOrVoltage: "Trang b\u1ECB an to\xE0n c\xE1 nh\xE2n",
      performance: "Ch\u1ED1ng va \u0111\u1EADp \xB7 Ch\u1ED1ng c\u1EAFt",
      weight: "0.85 kg (c\u1EA3 b\u1ED9)"
    },
    specs: [
      { label: "Th\xE0nh ph\u1EA7n b\u1ED9", value: "1 N\xF3n b\u1EA3o h\u1ED9 + 1 K\xEDnh ch\u1ED1ng s\u01B0\u01A1ng + 1 \u0110\xF4i g\u0103ng + 1 Ch\u1EE5p tai" },
      { label: "Ti\xEAu chu\u1EA9n b\u1EA3o v\u1EC7", value: "ANSI Z87.1 & EN388 ch\u1ED1ng c\u1EAFt c\u1EA5p 3" }
    ],
    variants: [
      {
        id: "vl-safety-01-4pc",
        label: "Combo \u0111\u1EA7y \u0111\u1EE7 4 m\xF3n an to\xE0n",
        price: 78e4,
        originalPrice: 95e4,
        inStock: true,
        sku: "MW-SAFE-4PC"
      }
    ],
    recommendedFor: "Th\u1EE3 c\u01A1 kh\xED, th\u1EE3 m\u1ED9c, ng\u01B0\u1EDDi d\xF9ng gia \u0111\xECnh \u0111\u1EA3m b\u1EA3o an to\xE0n m\u1EAFt & tay"
  }
];
var STORE_PRODUCTS = [
  ...BASE_PRODUCTS,
  ...EXTENDED_PRODUCTS,
  ...MISSING_CATALOG_PRODUCTS
];

// src/data/storeShowcase.ts
var FEATURED_CATEGORIES_16 = [
  {
    id: "may-han",
    name: "M\xE1y h\xE0n",
    tagline: "Que, MIG, TIG, Plasma, Laser",
    visualKind: "welder",
    accentColor: "#EA580C",
    categoryId: "may-han-phu-kien",
    routeSegment: "may-han",
    badgeText: "Hot"
  },
  {
    id: "may-khoan-pin",
    name: "M\xE1y khoan pin",
    tagline: "12V\u201321V Kh\xF4ng ch\u1ED5i than",
    visualKind: "drill",
    accentColor: "#DC2626",
    imageUrl: PUBLIC_IMAGES.cordlessDrill,
    categoryId: "dung-cu-dung-pin",
    routeSegment: "may-khoan-pin",
    badgeText: "\u0110a m\xE0u"
  },
  {
    id: "may-siet-bulong",
    name: "M\xE1y si\u1EBFt bulong",
    tagline: "330Nm \u2013 881Nm m\u1EDF \u1ED1c kh\u1ECFe",
    visualKind: "impact-wrench",
    accentColor: "#2563EB",
    categoryId: "dung-cu-dung-pin",
    routeSegment: "may-siet-bu-long-pin"
  },
  {
    id: "may-mai",
    name: "M\xE1y m\xE0i",
    tagline: "M\xE0i g\xF3c 100mm \u0111i\u1EC7n & pin",
    visualKind: "grinder",
    accentColor: "#0D9488",
    imageUrl: PUBLIC_IMAGES.angleGrinder,
    categoryId: "dung-cu-dung-dien",
    routeSegment: "may-mai"
  },
  {
    id: "may-nen-khi",
    name: "M\xE1y n\xE9n kh\xED",
    tagline: "Kh\xF4ng d\u1EA7u gi\u1EA3m \xE2m 30L\u201350L",
    visualKind: "compressor",
    accentColor: "#2563EB",
    categoryId: "dung-cu-khi-nen",
    routeSegment: "may-nen-khi"
  },
  {
    id: "may-rua-xe",
    name: "M\xE1y r\u1EEDa xe",
    tagline: "Ch\u1EC9nh \xE1p motor l\xF5i \u0111\u1ED3ng",
    visualKind: "washer",
    accentColor: "#2563EB",
    imageUrl: PUBLIC_IMAGES.pressureWasher,
    categoryId: "may-rua-ap-luc",
    routeSegment: "may-rua-xe"
  },
  {
    id: "may-duc-be-tong",
    name: "M\xE1y \u0111\u1EE5c b\xEA t\xF4ng",
    tagline: "\u0110\u1EE5c ph\xE1 17mm\u201330mm c\xF4ng tr\xECnh",
    visualKind: "demolition",
    accentColor: "#EA580C",
    categoryId: "dung-cu-dung-dien"
  },
  {
    id: "may-laser",
    name: "M\xE1y laser",
    tagline: "C\xE2n m\u1EF1c 12 tia xanh & th\u01B0\u1EDBc \u0111o",
    visualKind: "laser",
    accentColor: "#16A34A",
    imageUrl: PUBLIC_IMAGES.laserLevel,
    categoryId: "may-can-bang-laser"
  },
  {
    id: "may-cat-sat",
    name: "M\xE1y c\u1EAFt s\u1EAFt",
    tagline: "C\u1EAFt b\xE0n 355mm & c\u1EAFt h\u1EE3p kim",
    visualKind: "chop-saw",
    accentColor: "#0D9488",
    categoryId: "dung-cu-dung-dien"
  },
  {
    id: "thang-nhom",
    name: "Thang nh\xF4m",
    tagline: "Thang r\xFAt \u0111\xF4i ch\u1EEF A chu\u1EA9n EN131",
    visualKind: "ladder",
    accentColor: "#64748B",
    categoryId: "thang"
  },
  {
    id: "do-nghe",
    name: "\u0110\u1ED3 ngh\u1EC1",
    tagline: "B\u1ED9 tu\xFDp Cr-V, k\xECm VDE, th\xF9ng \u0111\u1ED3",
    visualKind: "handtools",
    accentColor: "#0F766E",
    imageUrl: PUBLIC_IMAGES.handToolSet,
    categoryId: "dung-cu-cam-tay"
  },
  {
    id: "phu-kien-may-han",
    name: "Ph\u1EE5 ki\u1EC7n m\xE1y h\xE0n",
    tagline: "M\u1EB7t n\u1EA1, s\xFAng MIG/TIG, b\xE9p c\u1EAFt",
    visualKind: "welding-accessory",
    accentColor: "#DC2626",
    categoryId: "may-han-phu-kien"
  },
  {
    id: "dung-cu-lam-vuon",
    name: "D\u1EE5ng c\u1EE5 l\xE0m v\u01B0\u1EDDn",
    tagline: "C\u01B0a x\xEDch mini & t\u1EC9a c\xE0nh pin",
    visualKind: "garden",
    accentColor: "#D97706",
    categoryId: "dung-cu-dung-pin"
  },
  {
    id: "pin-va-sac",
    name: "Pin & S\u1EA1c",
    tagline: "Pin d\xF2ng x\u1EA3 cao & s\u1EA1c nhanh M21",
    visualKind: "battery",
    accentColor: "#2563EB",
    categoryId: "dung-cu-dung-pin",
    routeSegment: "pin_va_sac"
  },
  {
    id: "may-hut-bui",
    name: "M\xE1y h\xFAt b\u1EE5i",
    tagline: "H\xFAt kh\xF4 \u01B0\u1EDBt th\xF9ng Inox & d\xF9ng pin",
    visualKind: "vacuum",
    accentColor: "#F59E0B",
    categoryId: "dung-cu-dung-dien"
  },
  {
    id: "bao-ho-lao-dong",
    name: "B\u1EA3o h\u1ED9 lao \u0111\u1ED9ng",
    tagline: "N\xF3n, k\xEDnh ch\u1ED1ng tia, g\u0103ng ch\u1ED1ng c\u1EAFt",
    visualKind: "safety",
    accentColor: "#DC2626",
    categoryId: "bao-ho-lao-dong"
  }
];
var KNOWLEDGE_GUIDES = [
  {
    id: "guide-welder",
    title: "Ph\xE2n bi\u1EC7t m\xE1y h\xE0n x\u1ECBn v\xE0 m\xE1y h\xE0n k\xE9m ch\u1EA5t l\u01B0\u1EE3ng ngo\xE0i th\u1ECB tr\u01B0\u1EDDng",
    readTime: "4 ph\xFAt \u0111\u1ECDc",
    tag: "K\u1EF9 thu\u1EADt h\xE0n",
    summary: "4 d\u1EA5u hi\u1EC7u ki\u1EC3m tra bi\u1EBFn \xE1p \u0111\u1ED3ng, t\u1EE5 l\u1ECDc ngu\u1ED3n, d\xF2ng h\xE0n th\u1EF1c t\u1EBF v\xE0 ch\u1EBF \u0111\u1ED9 b\u1EA3o h\xE0nh \u0111i\u1EC7n t\u1EED.",
    visualKind: "welder",
    accentColor: "#EA580C",
    relatedGroup: "may-han",
    bulletPoints: [
      "Ki\u1EC3m tra d\xF2ng h\xE0n th\u1EF1c t\u1EBF khi k\xE9o que 2.5mm v\xE0 3.2mm li\xEAn t\u1EE5c 5\u201310 que, m\xE1y chu\u1EA9n gi\u1EEF h\u1ED3 quang \xEAm kh\xF4ng b\u1ECB ng\u1EAFt t\u1EE5t \xE1p.",
      "Quan s\xE1t c\u1ECDc c\u1EAFm d\xE2y h\xE0n: m\xE1y ch\xEDnh h\xE3ng d\xF9ng c\u1ECDc \u0111\u1ED3ng l\u1EDBn (35\u201350mm) ch\u1EAFc ch\u1EAFn, kh\xF4ng n\xF3ng ch\u1EA3y khi t\u1EA3i cao.",
      "Tr\u1ECDng l\u01B0\u1EE3ng ru\u1ED9t bo m\u1EA1ch v\xE0 bi\u1EBFn \xE1p ngu\u1ED3n: tr\xE1nh m\xE1y qu\xE1 nh\u1EB9 r\u1ED7ng ru\u1ED9t ho\u1EB7c thi\u1EBFu t\u1EA3n nhi\u1EC7t nh\xF4m d\xE0y.",
      "Lu\xF4n qu\xE9t m\xE3 QR b\u1EA3o h\xE0nh \u0111i\u1EC7n t\u1EED ch\xEDnh h\xE3ng (Jasic, Dekton, Total) v\xE0 y\xEAu c\u1EA7u th\u1EED m\xE1y tr\u1EF1c ti\u1EBFp tr\u01B0\u1EDBc khi thanh to\xE1n."
    ]
  },
  {
    id: "guide-drill",
    title: "5 \u0111i\u1EC1u l\u01B0u \xFD quan tr\u1ECDng khi ch\u1ECDn m\xE1y khoan pin & b\xE0n c\u1EAFt cho ng\u01B0\u1EDDi m\u1EDBi",
    readTime: "5 ph\xFAt \u0111\u1ECDc",
    tag: "Ch\u1ECDn mua th\xF4ng minh",
    summary: "C\xE1ch ch\u1ECDn \u0111\u1ED9ng c\u01A1 Brushless, l\u1EF1c si\u1EBFt Nm ph\xF9 h\u1EE3p v\xE0 h\u1EC7 ch\xE2n pin ph\u1ED5 th\xF4ng \u0111\u1EC3 ti\u1EBFt ki\u1EC7m chi ph\xED.",
    visualKind: "drill",
    accentColor: "#DC2626",
    relatedGroup: "may-khoan-pin",
    bulletPoints: [
      "\u01AFu ti\xEAn \u0111\u1ED9ng c\u01A1 kh\xF4ng ch\u1ED5i than (Brushless) gi\xFAp ti\u1EBFt ki\u1EC7m 30% pin, m\xE1y m\xE1t h\u01A1n v\xE0 kh\xF4ng ph\u1EA3i thay ch\u1ED5i than.",
      "Ch\u1ECDn l\u1EF1c si\u1EBFt \u0111\xFAng nhu c\u1EA7u: gia \u0111\xECnh & l\u1EAFp t\u1EE7 ch\u1ECDn 45\u201360 Nm (12V\u201316.8V); th\u1EE3 khoan t\u01B0\u1EDDng & s\u1EAFt d\xE0y ch\u1ECDn 90\u2013158 Nm.",
      "Ch\u1ECDn ch\xE2n pin ph\u1ED5 th\xF4ng (M21 / LXT 18V) \u0111\u1EC3 d\xF9ng chung 1 c\u1EE5c pin cho m\xE1y khoan, m\xE1y m\xE0i, m\xE1y si\u1EBFt bu l\xF4ng v\xE0 qu\u1EA1t pin.",
      "Ch\xFA \xFD t\xEDnh n\u0103ng b\u1EA3o v\u1EC7 c\u1ED5 tay (Anti-Kickback / AutoStop) n\u1EBFu th\u01B0\u1EDDng xuy\xEAn khoan s\u1EAFt ho\u1EB7c khoan r\xFAt l\xF5i.",
      "N\xEAn ch\u1ECDn \u0111\u1EA7u k\u1EB9p kim lo\u1EA1i 13mm c\xF3 kh\xF3a tr\u1EE5c Auto-Lock \u0111\u1EC3 kh\xF4ng b\u1ECB tu\u1ED9t m\u0169i khoan khi \u0111\u1EA3o chi\u1EC1u."
    ]
  },
  {
    id: "guide-washer",
    title: "H\u01B0\u1EDBng d\u1EABn d\xF9ng m\xE1y r\u1EEDa xe ch\u1EC9nh \xE1p r\u1EEDa \u0111i\u1EC1u h\xF2a & \xF4 t\xF4 \u0111\xFAng c\xE1ch",
    readTime: "3 ph\xFAt \u0111\u1ECDc",
    tag: "B\u1EA3o d\u01B0\u1EE1ng thi\u1EBFt b\u1ECB",
    summary: "Ch\u1EC9nh \xE1p l\u1EF1c 30\u201340 Bar khi x\u1ECBt d\xE0n l\u1EA1nh \u0111i\u1EC1u h\xF2a v\xE0 x\u1EA3 air \u0111\xFAng c\xE1ch gi\xFAp b\u1EC1n ph\u1EDBt m\xE1y.",
    visualKind: "washer",
    accentColor: "#2563EB",
    relatedGroup: "may-rua-xe",
    bulletPoints: [
      "Lu\xF4n l\u1EAFp l\u1ECDc r\xE1c \u1EDF \u0111\u1EA7u d\xE2y h\xFAt n\u01B0\u1EDBc \u0111\u1EC3 tr\xE1nh c\xE1t s\u1ECFi l\u1ECDt v\xE0o bu\u1ED3ng piston l\xE0m tr\u1EA7y x\u01B0\u1EDBc ph\u1EDBt.",
      "Khi r\u1EEDa d\xE0n l\u1EA1nh m\xE1y l\u1EA1nh, v\u1EB7n n\xFAm ch\u1EC9nh \xE1p xu\u1ED1ng m\u1EE9c 30\u201340 Bar v\xE0 xoay \u0111\u1EA7u b\xE9c sang tia qu\u1EA1t x\xF2e r\u1ED9ng.",
      "Sau khi t\u1EAFt c\xF4ng t\u1EAFc m\xE1y, lu\xF4n b\xF3p c\xF2 s\xFAng 2 gi\xE2y \u0111\u1EC3 x\u1EA3 h\u1EBFt \xE1p l\u1EF1c n\u01B0\u1EDBc d\u01B0 trong d\xE2y cao \xE1p."
    ]
  },
  {
    id: "guide-battery",
    title: "B\xED quy\u1EBFt b\u1EA3o qu\u1EA3n Pin Lithium gi\xFAp tu\u1ED5i th\u1ECD t\u0103ng g\u1EA5p \u0111\xF4i sau 2 n\u0103m",
    readTime: "3 ph\xFAt \u0111\u1ECDc",
    tag: "M\u1EB9o d\xF9ng pin",
    summary: "Kh\xF4ng s\u1EA1c pin ngay khi v\u1EEBa x\u1EA3 n\xF3ng v\xE0 gi\u1EEF m\u1EE9c dung l\u01B0\u1EE3ng 40\u201360% n\u1EBFu c\u1EA5t l\xE2u ng\xE0y.",
    visualKind: "battery",
    accentColor: "#0D9488",
    relatedGroup: "pin-va-sac",
    bulletPoints: [
      "\u0110\u1EC3 pin ngu\u1ED9i t\u1EF1 nhi\xEAn 10\u201315 ph\xFAt sau khi l\xE0m vi\u1EC7c n\u1EB7ng tr\u01B0\u1EDBc khi c\u1EAFm v\xE0o b\u1ED9 s\u1EA1c nhanh.",
      "Tr\xE1nh \u0111\u1EC3 pin c\u1EA1n ki\u1EC7t v\u1EC1 0V trong th\u1EDDi gian d\xE0i v\xEC d\u1EC5 l\xE0m l\u1EC7ch cell pin.",
      "V\u1EC7 sinh s\u1EA1ch b\u1EE5i kim lo\u1EA1i \u1EDF khe ti\u1EBFp x\xFAc ch\xE2n pin tr\u01B0\u1EDBc khi l\u1EAFp v\xE0o m\xE1y \u0111\u1EC3 tr\xE1nh \u0111\xE1nh l\u1EEDa."
    ]
  },
  {
    id: "guide-safety",
    title: "An to\xE0n lao \u0111\u1ED9ng khi v\u1EADn h\xE0nh m\xE1y m\xE0i g\xF3c 100mm v\xE0 m\xE1y c\u1EAFt s\u1EAFt b\xE0n",
    readTime: "4 ph\xFAt \u0111\u1ECDc",
    tag: "An to\xE0n th\u1EE3",
    summary: "Tuy\u1EC7t \u0111\u1ED1i kh\xF4ng th\xE1o v\xE0nh ch\u1EAFn tia l\u1EEDa v\xE0 lu\xF4n \u0111eo k\xEDnh b\u1EA3o h\u1ED9 \u0111\u1EA1t chu\u1EA9n ANSI.",
    visualKind: "safety",
    accentColor: "#DC2626",
    relatedGroup: "bao-ho-lao-dong",
    bulletPoints: [
      "Gi\u1EEF nguy\xEAn v\xE0nh b\u1EA3o v\u1EC7 th\xE9p tr\xEAn m\xE1y m\xE0i v\xE0 lu\xF4n \u0111\u1EE9ng l\u1EC7ch h\u01B0\u1EDBng v\u0103ng c\u1EE7a tia l\u1EEDa.",
      "Ki\u1EC3m tra h\u1EA1n s\u1EED d\u1EE5ng v\xE0 v\u1EBFt n\u1EE9t tr\xEAn \u0111\xE1 c\u1EAFt tr\u01B0\u1EDBc khi l\u1EAFp; kh\xF4ng d\xF9ng \u0111\xE1 c\u1EAFt m\u1ECFng \u0111\u1EC3 m\xE0i ngang.",
      "\u01AFu ti\xEAn d\xF2ng m\xE1y m\xE0i c\xF3 t\xEDnh n\u0103ng ch\u1ED1ng kh\u1EDFi \u0111\u1ED9ng l\u1EA1i (Anti-Restart) khi m\u1EA5t \u0111i\u1EC7n \u0111\u1ED9t ng\u1ED9t."
    ]
  }
];
var TIKTOK_REVIEWS = [
  {
    id: "tt-01",
    title: "Test th\u1EF1c t\u1EBF Dekton MIG-250 kh\xF4ng d\xF9ng kh\xED tr\xEAn s\u1EAFt h\u1ED9p 1 ly si\xEAu m\u1ECFng",
    reviewer: "@gpatools.review",
    duration: "01:18",
    viewsLabel: "128.4K l\u01B0\u1EE3t xem",
    likesLabel: "6.2K",
    productId: "wl-mig-01",
    visualKind: "welder",
    accentColor: "#2563EB",
    highlights: [
      "H\xE0n k\xE9o li\xEAn t\u1EE5c tr\xEAn t\xF4n h\u1ED9p 0.9mm kh\xF4ng b\u1ECB l\u1EE7ng",
      "M\u1ED1i h\xE0n s\u1EA1ch \xEDt b\u1EAFn tia, g\xF5 nh\u1EB9 l\xE0 bong l\u1EDBp thu\u1ED1c",
      "Th\u1EED th\u1EF1c t\u1EBF c\xF9ng th\u1EE3 m\u1EDBi l\xE0m quen trong 3 ph\xFAt"
    ]
  },
  {
    id: "tt-02",
    title: "Th\u1EED \u0111\u1ED9 b\u1EC1n ch\u1ED1ng v\u1EB7n c\u1ED5 tay Milwaukee M18 FPD3 khi k\u1EB9t m\u0169i khoan s\u1EAFt d\xE0y",
    reviewer: "@kythuat.gpa",
    duration: "00:54",
    viewsLabel: "94.1K l\u01B0\u1EE3t xem",
    likesLabel: "4.8K",
    productId: "vl-drill-01",
    visualKind: "drill",
    accentColor: "#DC2626",
    highlights: [
      "C\u1EA3m bi\u1EBFn AutoStop t\u1EF1 ng\u1EAFt trong t\xEDch t\u1EAFc khi m\u0169i khoan b\u1ECB k\u1EB9t",
      "Khoan r\xFAt l\xF5i phi 65mm qua t\u01B0\u1EDDng g\u1EA1ch nhanh g\u1EA5p \u0111\xF4i m\xE1y th\u01B0\u1EDDng",
      "So s\xE1nh tr\u1EF1c ti\u1EBFp v\u1EDBi d\xF2ng kh\xF4ng c\xF3 c\u1EA3m bi\u1EBFn ch\u1ED1ng gi\u1EADt"
    ]
  },
  {
    id: "tt-03",
    title: "\u0110o l\u1EF1c m\u1EDF \u1ED1c b\xE1nh xe t\u1EA3i nh\u1EB9 b\u1EB1ng Dekton M21-IW550Pro & Hukan Gen 3",
    reviewer: "@gara.gpatools",
    duration: "01:32",
    viewsLabel: "165.0K l\u01B0\u1EE3t xem",
    likesLabel: "8.9K",
    productId: "iw-dekton-01",
    visualKind: "impact-wrench",
    accentColor: "#D97706",
    highlights: [
      "Th\xE1o g\u1ECDn bulong 22mm r\u1EC9 s\xE9t ch\u1EC9 trong 2 gi\xE2y b\xF3p c\xF2",
      "Ch\u1EBF \u0111\u1ED9 t\u1EF1 d\u1EEBng th\xF4ng minh gi\xFAp \u1ED1c kh\xF4ng r\u01A1i m\u1EA5t khi m\u1EDF tr\xEAn cao",
      "Pin 4.0Ah m\u1EDF li\xEAn t\u1EE5c h\u01A1n 80 con bulong b\xE1nh xe"
    ]
  },
  {
    id: "tt-04",
    title: "So s\xE1nh h\xFAt b\u1EE5i khoan t\u01B0\u1EDDng Stanley 23L vs Dekton pin M21 c\u1EF1c g\u1ECDn",
    reviewer: "@congtrinh.gpa",
    duration: "01:05",
    viewsLabel: "72.6K l\u01B0\u1EE3t xem",
    likesLabel: "3.5K",
    productId: "vc-stanley-01",
    visualKind: "vacuum",
    accentColor: "#F59E0B",
    highlights: [
      "H\xFAt s\u1EA1ch v\u1EE5n b\xEA t\xF4ng v\xE0 n\u01B0\u1EDBc \u0111\u1ECDng ch\u1EC9 sau 1 l\u01B0\u1EE3t \u0111i \u0111\u1EA7u h\xFAt",
      "M\xE0ng l\u1ECDc HEPA r\u1EEDa n\u01B0\u1EDBc s\u1EA1ch l\u1EA1i nh\u01B0 m\u1EDBi sau c\xF4ng tr\xECnh",
      "G\u1EE3i \xFD ch\u1ECDn m\xE1y pin c\u1EA7m tay hay m\xE1y th\xF9ng \u0111i\u1EC7n 23L cho t\u1EEBng nh\xE0"
    ]
  }
];
var FEATURED_NEWS = [
  {
    id: "news-01",
    title: "B\u1EA3ng gi\xE1 Combo Pin & S\u1EA1c M21 gi\u1EA3m \u0111\u1EBFn 20% t\u1EA1i GPA Tools th\xE1ng n\xE0y",
    publishedAt: "30/11/2026",
    category: "Khuy\u1EBFn m\xE3i",
    summary: "\xC1p d\u1EE5ng cho to\xE0n b\u1ED9 combo Makita, Dekton, Hukan v\xE0 Milwaukee k\xE8m \u01B0u \u0111\xE3i mi\u1EC5n ph\xED v\u1EADn chuy\u1EC3n.",
    visualKind: "battery",
    accentColor: "#DC2626",
    imageUrl: PUBLIC_IMAGES.cordlessDrill,
    relatedProductId: "cb-dekton-01",
    content: [
      "Ch\u01B0\u01A1ng tr\xECnh \u01B0u \u0111\xE3i \u0111\u1EB7c bi\u1EC7t cu\u1ED1i th\xE1ng t\u1EA1i h\u1EC7 th\u1ED1ng GPA (Gia Ph\xFAc \xC2n) Tools gi\xFAp anh em th\u1EE3 t\u1ED1i \u01B0u chi ph\xED l\xEAn \u0111\u1EDDi b\u1ED9 m\xE1y d\xF9ng pin kh\xF4ng ch\u1ED5i than.",
      "To\xE0n b\u1ED9 combo m\xE1y khoan, m\xE1y m\xE0i g\xF3c, m\xE1y si\u1EBFt bu l\xF4ng thu\u1ED9c h\u1EC7 sinh th\xE1i ch\xE2n pin ph\u1ED5 th\xF4ng M21 \u0111\u01B0\u1EE3c gi\u1EA3m tr\u1EF1c ti\u1EBFp t\u1EEB 15% \u0111\u1EBFn 20%, t\u1EB7ng k\xE8m t\xFAi \u0111\u1EF1ng v\xE0 h\u1ED7 tr\u1EE3 \u0111\u1ED5i m\u1EDBi 15 ng\xE0y n\u1EBFu ph\xE1t sinh l\u1ED7i k\u1EF9 thu\u1EADt.",
      "Kh\xE1ch h\xE0ng \u0111\u1EB7t \u0111\u01A1n t\u1EEB 1.500.000\u0111 \u0111\u01B0\u1EE3c mi\u1EC5n ph\xED giao h\xE0ng to\xE0n qu\u1ED1c v\xE0 ki\u1EC3m tra, th\u1EED t\u1EA3i m\xE1y tr\u01B0\u1EDBc khi thanh to\xE1n COD."
    ]
  },
  {
    id: "news-02",
    title: "Ra m\u1EAFt d\xF2ng m\xE1y h\xE0n Laser Fiber 1500W l\xE0m m\xE1t kh\xED nh\u1ECF g\u1ECDn cho x\u01B0\u1EDFng v\u1EEBa",
    publishedAt: "28/11/2026",
    category: "C\xF4ng ngh\u1EC7 m\u1EDBi",
    summary: "Kh\xF4ng c\u1EA7n b\xECnh n\u01B0\u1EDBc l\xE0m m\xE1t c\u1ED3ng k\u1EC1nh, d\u1EC5 di chuy\u1EC3n ra c\xF4ng tr\xECnh thi c\xF4ng c\u1EEDa Inox.",
    visualKind: "welder",
    accentColor: "#EA580C",
    relatedProductId: "wl-laser-weld-01",
    content: [
      "Th\u1EBF h\u1EC7 m\xE1y h\xE0n Laser l\xE0m m\xE1t kh\xED 1500W m\u1EDBi \u0111\xE3 c\xF3 m\u1EB7t t\u1EA1i showroom GPA Tools Qu\u1EADn 10 & \u0110\u1ED1ng \u0110a \u0111\u1EC3 anh em th\u1EE3 c\u01A1 kh\xED tr\u1EA3i nghi\u1EC7m th\u1EF1c t\u1EBF.",
      "\u01AFu \u0111i\u1EC3m l\u1EDBn nh\u1EA5t l\xE0 t\u1ED1c \u0111\u1ED9 h\xE0n nhanh g\u1EA5p 4\u20135 l\u1EA7n m\xE1y h\xE0n TIG truy\u1EC1n th\u1ED1ng, \u0111\u01B0\u1EDDng h\xE0n tr\u1EAFng s\xE1ng g\u1EA7n nh\u01B0 kh\xF4ng c\u1EA7n \u0111\xE1nh b\xF3ng l\u1EA1i v\xE0 t\xEDch h\u1EE3p s\u1EB5n ch\u1EBF \u0111\u1ED9 c\u1EAFt laser + t\u1EA9y r\u1EC9 b\u1EC1 m\u1EB7t."
    ]
  },
  {
    id: "news-03",
    title: "Khai tr\u01B0\u01A1ng tr\u1EA1m b\u1EA3o h\xE0nh & ki\u1EC3m tra pin mi\u1EC5n ph\xED t\u1EA1i TP.HCM v\xE0 H\xE0 N\u1ED9i",
    publishedAt: "24/11/2026",
    category: "D\u1ECBch v\u1EE5 GPA",
    summary: "H\u1ED7 tr\u1EE3 \u0111o n\u1ED9i tr\u1EDF cell pin, v\u1EC7 sinh c\u1ED5 g\xF3p v\xE0 tra m\u1EE1 h\u1ED9p s\u1ED1 mi\u1EC5n ph\xED cho kh\xE1ch h\xE0ng \u0111\xE3 mua m\xE1y.",
    visualKind: "handtools",
    accentColor: "#0F766E",
    imageUrl: PUBLIC_IMAGES.handToolSet,
    relatedProductId: "bt-dekton-01",
    content: [
      "Nh\u1EB1m \u0111\u1ED3ng h\xE0nh l\xE2u d\xE0i c\xF9ng kh\xE1ch h\xE0ng c\xF4ng tr\xECnh, GPA Tools ch\xEDnh th\u1EE9c tri\u1EC3n khai khu v\u1EF1c b\u1EA3o d\u01B0\u1EE1ng nhanh t\u1EA1i c\u1EA3 hai chi nh\xE1nh TP.HCM v\xE0 H\xE0 N\u1ED9i.",
      "Ch\u1EC9 c\u1EA7n \u0111\u1ECDc s\u1ED1 \u0111i\u1EC7n tho\u1EA1i mua h\xE0ng, k\u1EF9 thu\u1EADt vi\xEAn s\u1EBD ki\u1EC3m tra t\xECnh tr\u1EA1ng cell pin, v\u1EC7 sinh m\xE1y khoan/m\xE0i v\xE0 c\u1EADp nh\u1EADt b\u1EA3o h\xE0nh \u0111i\u1EC7n t\u1EED trong v\xF2ng 15 ph\xFAt."
    ]
  },
  {
    id: "news-04",
    title: "So s\xE1nh chi ti\u1EBFt m\xE1y r\u1EEDa xe ch\u1EC9nh \xE1p Dekton 2800W b\u1EA3n d\xE2y 12m v\xE0 20m",
    publishedAt: "19/11/2026",
    category: "\u0110\xE1nh gi\xE1 s\u1EA3n ph\u1EA9m",
    summary: "\u0110o th\u1EF1c t\u1EBF \xE1p l\u1EF1c 150 Bar v\xE0 l\u01B0u l\u01B0\u1EE3ng n\u01B0\u1EDBc khi r\u1EEDa xe b\xE1n t\u1EA3i, s\xE2n rong r\xEAu.",
    visualKind: "washer",
    accentColor: "#2563EB",
    imageUrl: PUBLIC_IMAGES.pressureWasher,
    relatedProductId: "vl-washer-01",
    content: [
      "Dekton DK-CWR2800F s\u1EED d\u1EE5ng motor c\u1EA3m \u1EE9ng t\u1EEB l\xF5i \u0111\u1ED3ng ch\u1EA1y \xEAm v\u01B0\u1EE3t tr\u1ED9i so v\u1EDBi d\xF2ng ch\u1ED5i than truy\u1EC1n th\u1ED1ng.",
      "N\u1EBFu b\u1EA1n ch\u1EC9 r\u1EEDa xe m\xE1y ho\u1EB7c v\u1EC7 sinh ban c\xF4ng g\u1EA7n v\xF2i n\u01B0\u1EDBc, b\u1EA3n d\xE2y 12m \u0111\xE3 r\u1EA5t g\u1ECDn g\xE0ng; v\u1EDBi nh\xE0 c\xF3 s\xE2n r\u1ED9ng ho\u1EB7c r\u1EEDa \xF4 t\xF4 v\xF2ng quanh xe kh\xF4ng c\u1EA7n d\u1EDDi m\xE1y, b\u1EA3n d\xE2y 20m kh\u1EDBp n\u1ED1i nhanh \u0111\u1ED3ng s\u1EBD ti\u1EC7n l\u1EE3i h\u01A1n nhi\u1EC1u."
    ]
  },
  {
    id: "news-05",
    title: "Top 4 d\u1EE5ng c\u1EE5 c\u1EA7m tay kh\xF4ng th\u1EC3 thi\u1EBFu trong c\u1ED1p xe gia \u0111\xECnh d\u1ECBp cu\u1ED1i n\u0103m",
    publishedAt: "14/11/2026",
    category: "T\u01B0 v\u1EA5n",
    summary: "B\u1ED9 tu\xFDp Cr-V 108 chi ti\u1EBFt, m\xE1y b\u01A1m l\u1ED1p kh\xF4ng d\u1EA7u v\xE0 \u0111\xE8n pin l\xE0m vi\u1EC7c si\xEAu s\xE1ng.",
    visualKind: "handtools",
    accentColor: "#0D9488",
    imageUrl: PUBLIC_IMAGES.angleGrinder,
    relatedProductId: "vl-hand-01",
    content: [
      "Chu\u1EA9n b\u1ECB s\u1EB5n m\u1ED9t b\u1ED9 tu\xFDp 108 chi ti\u1EBFt th\xE9p Cr-V v\xE0 b\u1ED9 k\xECm c\xE1ch \u0111i\u1EC7n 1000V gi\xFAp b\u1EA1n t\u1EF1 x\u1EED l\xFD nhanh c\xE1c s\u1EF1 c\u1ED1 nh\u1ECF t\u1EA1i nh\xE0 ho\u1EB7c tr\xEAn \u0111\u01B0\u1EDDng.",
      "T\u1EA5t c\u1EA3 s\u1EA3n ph\u1EA9m t\u1EA1i GPA Tools \u0111\u1EC1u \u0111\u01B0\u1EE3c \u0111\xF3ng h\u1ED9p g\u1ECDn g\xE0ng v\u1EDBi khay \u0111\xFAc \u0111\u1ECBnh h\xECnh ch\u1ED1ng x\xF4 l\u1EC7ch khi \u0111\u1EC3 trong c\u1ED1p xe."
    ]
  }
];

// admin_page/server/adminSeed.ts
function createInitialBanners(now = (/* @__PURE__ */ new Date()).toISOString()) {
  return [
    {
      id: "bn-hero-1",
      title: "C\xF4ng c\u1EE5 & thi\u1EBFt b\u1ECB k\u1EF9 thu\u1EADt cho m\u1ECDi c\xF4ng vi\u1EC7c",
      eyebrow: "C\xF4ng c\u1EE5 ch\xEDnh h\xE3ng",
      subtitle: "\u0110\u1EA7y \u0111\u1EE7 d\u1EE5ng c\u1EE5 d\xF9ng pin, d\xF9ng \u0111i\u1EC7n, \u0111\u1ED3 ngh\u1EC1 c\u1EA7m tay v\xE0 thi\u1EBFt b\u1ECB k\u1EF9 thu\u1EADt cho th\u1EE3 v\xE0 gia \u0111\xECnh.",
      imageUrl: HERO_BANNER_IMAGE,
      linkUrl: "/san-pham",
      actionLabel: "Kh\xE1m ph\xE1 s\u1EA3n ph\u1EA9m",
      position: "hero",
      sortOrder: 1,
      isVisible: true,
      updatedAt: now,
      updatedBy: "H\u1EC7 th\u1ED1ng"
    },
    {
      id: "bn-hero-2",
      title: "M\u1EA1nh m\u1EBD, linh ho\u1EA1t, s\u1EB5n s\xE0ng thi c\xF4ng",
      eyebrow: "D\u1EE5ng c\u1EE5 d\xF9ng pin",
      subtitle: "Kh\xE1m ph\xE1 c\xE1c d\xF2ng m\xE1y khoan pin v\xE0 ph\u1EE5 ki\u1EC7n ch\xEDnh h\xE3ng ph\xF9 h\u1EE3p cho x\u01B0\u1EDFng, c\xF4ng tr\xECnh v\xE0 gia \u0111\xECnh.",
      imageUrl: PUBLIC_IMAGES.cordlessDrill,
      linkUrl: "/dung-cu-dung-pin",
      actionLabel: "Xem m\xE1y d\xF9ng pin",
      position: "hero",
      targetCategoryId: "dung-cu-dung-pin",
      sortOrder: 2,
      isVisible: true,
      updatedAt: now,
      updatedBy: "H\u1EC7 th\u1ED1ng"
    },
    {
      id: "bn-hero-3",
      title: "\u0110o ch\xEDnh x\xE1c, thi c\xF4ng chu\u1EA9n t\u1EEBng milimet",
      eyebrow: "Thi\u1EBFt b\u1ECB \u0111o l\u01B0\u1EDDng",
      subtitle: "T\xECm thi\u1EBFt b\u1ECB \u0111o l\u01B0\u1EDDng v\xE0 m\xE1y c\xE2n b\u1EB1ng laser h\u1ED7 tr\u1EE3 c\u0103n ch\u1EC9nh nhanh, r\xF5 v\xE0 ch\xEDnh x\xE1c.",
      imageUrl: PUBLIC_IMAGES.laserLevel,
      linkUrl: "/thiet-bi-kiem-tra-do-luong",
      actionLabel: "Kh\xE1m ph\xE1 thi\u1EBFt b\u1ECB \u0111o",
      position: "hero",
      targetCategoryId: "thiet-bi-kiem-tra-do-luong",
      sortOrder: 3,
      isVisible: true,
      updatedAt: now,
      updatedBy: "H\u1EC7 th\u1ED1ng"
    },
    {
      id: "bn-hero-4",
      title: "L\xE0m s\u1EA1ch nhanh v\u1EDBi thi\u1EBFt b\u1ECB ph\xF9 h\u1EE3p",
      eyebrow: "M\xE1y r\u1EEDa \xE1p l\u1EF1c",
      subtitle: "Ch\u1ECDn m\xE1y r\u1EEDa xe v\xE0 thi\u1EBFt b\u1ECB v\u1EC7 sinh \xE1p l\u1EF1c cho nhu c\u1EA7u gia \u0111\xECnh, gara v\xE0 x\u01B0\u1EDFng d\u1ECBch v\u1EE5.",
      imageUrl: PUBLIC_IMAGES.pressureWasher,
      linkUrl: "/may-rua-ap-luc",
      actionLabel: "Xem m\xE1y r\u1EEDa \xE1p l\u1EF1c",
      position: "hero",
      targetCategoryId: "may-rua-ap-luc",
      sortOrder: 4,
      isVisible: true,
      updatedAt: now,
      updatedBy: "H\u1EC7 th\u1ED1ng"
    }
  ];
}
function createInitialArticles(products, now = (/* @__PURE__ */ new Date()).toISOString()) {
  const visualFallbackImage = {
    welder: PUBLIC_IMAGES.angleGrinder,
    drill: PUBLIC_IMAGES.cordlessDrill,
    washer: PUBLIC_IMAGES.pressureWasher,
    battery: PUBLIC_IMAGES.cordlessDrill,
    safety: PUBLIC_IMAGES.handToolSet,
    handtools: PUBLIC_IMAGES.handToolSet
  };
  const guides = KNOWLEDGE_GUIDES.map((g, idx) => {
    const matchedProd = products.find((p) => p.categoryId === g.relatedGroup || p.subCategory.toLowerCase().includes("h\xE0n"));
    return {
      id: g.id,
      title: g.title,
      slug: toSlug(g.title),
      category: "guide",
      tag: g.tag,
      readTime: g.readTime,
      summary: g.summary,
      content: g.bulletPoints,
      thumbnailUrl: visualFallbackImage[g.visualKind] ?? PUBLIC_IMAGES.handToolSet,
      authorName: "\u0110\u1ED9i ng\u0169 k\u1EF9 thu\u1EADt GPA",
      relatedProductId: matchedProd?.id,
      publishedAt: new Date(Date.now() - (idx + 2) * 864e5).toISOString().slice(0, 10),
      sortOrder: idx + 1,
      isPublished: true,
      updatedAt: now,
      updatedBy: "H\u1EC7 th\u1ED1ng"
    };
  });
  const news = FEATURED_NEWS.map((n, idx) => ({
    id: n.id,
    title: n.title,
    slug: toSlug(n.title),
    category: "news",
    tag: n.category,
    readTime: "3 ph\xFAt \u0111\u1ECDc",
    summary: n.summary,
    content: n.content,
    thumbnailUrl: n.imageUrl ?? visualFallbackImage[n.visualKind] ?? PUBLIC_IMAGES.cordlessDrill,
    authorName: "Ban bi\xEAn t\u1EADp GPA Tools",
    relatedProductId: n.relatedProductId,
    publishedAt: n.publishedAt.includes("/") ? n.publishedAt.split("/").reverse().join("-") : n.publishedAt,
    sortOrder: guides.length + idx + 1,
    isPublished: true,
    updatedAt: now,
    updatedBy: "H\u1EC7 th\u1ED1ng"
  }));
  return [...guides, ...news];
}
function createInitialVideoReviews(products, now = (/* @__PURE__ */ new Date()).toISOString()) {
  const visualFallbackImage = {
    welder: PUBLIC_IMAGES.angleGrinder,
    drill: PUBLIC_IMAGES.cordlessDrill,
    "impact-wrench": PUBLIC_IMAGES.cordlessDrill,
    vacuum: PUBLIC_IMAGES.pressureWasher
  };
  return TIKTOK_REVIEWS.map((v, idx) => {
    const linked = products.find((p) => p.id === v.productId);
    return {
      id: v.id,
      title: v.title,
      platform: "tiktok",
      reviewer: v.reviewer,
      videoUrl: "https://www.tiktok.com",
      thumbnailUrl: linked?.imageUrl || visualFallbackImage[v.visualKind] || PUBLIC_IMAGES.cordlessDrill,
      duration: v.duration,
      viewsLabel: v.viewsLabel,
      likesLabel: v.likesLabel,
      productId: linked?.id ?? v.productId,
      productName: linked?.name ?? "",
      highlights: v.highlights,
      sortOrder: idx + 1,
      isPublished: true,
      updatedAt: now,
      updatedBy: "H\u1EC7 th\u1ED1ng"
    };
  });
}
function createInitialAdminDatabase() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const daysAgo = (days) => new Date(Date.now() - days * 864e5).toISOString();
  const products = STORE_PRODUCTS.map((p, index) => {
    const stockSeed = p.inStock ? index % 7 === 0 ? 4 : 18 + index % 25 : 0;
    const hasCostSample = index % 5 !== 4;
    const costPrice = hasCostSample ? Math.round(p.price * 0.72 / 1e3) * 1e3 : null;
    const discountPercent = p.originalPrice && p.originalPrice > p.price ? Math.round((p.originalPrice - p.price) / p.originalPrice * 100) : void 0;
    return {
      id: p.id,
      slug: p.slug,
      sku: p.sku,
      barcode: `89360${String(1e6 + index).slice(-7)}`,
      name: p.name,
      brand: p.brand,
      categoryId: p.categoryId,
      subCategory: p.subCategory,
      powerSource: p.powerSource,
      costPrice,
      price: p.price,
      originalPrice: p.originalPrice,
      promoPrice: p.originalPrice && p.originalPrice > p.price ? p.price : void 0,
      discountPercent,
      stockQuantity: stockSeed,
      minStockThreshold: 5,
      isPublished: true,
      imageUrl: p.imageUrl,
      galleryImages: p.galleryImages ?? (p.imageUrl ? [p.imageUrl] : []),
      shortSummary: p.shortSummary,
      description: p.description,
      specs: p.specs,
      origin: p.origin,
      warrantyMonths: p.warrantyMonths,
      weightKg: Number((1.2 + index % 8 * 0.65).toFixed(2)),
      dimensionsCm: "32 x 24 x 11 cm",
      relatedProductIds: [],
      suggestedProductIds: [],
      salesCount: 8 + index % 32,
      rating: p.rating,
      reviewCount: p.reviewCount,
      variants: p.variants.map((v, vIdx) => ({
        id: v.id,
        label: v.label,
        sku: v.sku,
        model: p.versionLabel,
        colorName: v.colorName ?? p.colorName,
        colorHex: v.colorHex ?? p.colorHex,
        powerSpec: p.highlights.powerOrVoltage,
        version: p.versionLabel,
        costPrice: hasCostSample ? Math.round(v.price * 0.72 / 1e3) * 1e3 : null,
        price: v.price,
        originalPrice: v.originalPrice,
        stockQuantity: v.inStock ? Math.max(2, stockSeed - vIdx * 3) : 0,
        inStock: v.inStock
      })),
      seo: {
        seoTitle: `${p.name} | Ch\xEDnh h\xE3ng GPA Tools`,
        metaDescription: p.shortSummary,
        slug: p.slug,
        canonicalUrl: `/${p.categoryId}/${toSlug(p.subCategory)}/${p.slug}`,
        metaRobots: "index,follow",
        focusKeywords: [p.name.split(" ").slice(0, 4).join(" "), p.brand, p.subCategory],
        ogTitle: p.name,
        ogDescription: p.shortSummary,
        ogImage: p.imageUrl ?? "",
        imageAlt: p.name,
        schemaType: "Product"
      },
      createdAt: daysAgo(45 - index % 30),
      updatedAt: now,
      isDemoData: false
    };
  });
  const categories = [];
  STORE_CATEGORIES.filter((c) => c.id !== "mua-sam-theo-thuong-hieu").forEach((cat, idx) => {
    categories.push({
      id: cat.id,
      name: cat.name,
      slug: cat.id,
      parentId: null,
      level: 1,
      sortOrder: idx + 1,
      description: cat.description,
      attributeFilters: ["Th\u01B0\u01A1ng hi\u1EC7u", "Ngu\u1ED3n n\u0103ng l\u01B0\u1EE3ng", "Kho\u1EA3ng gi\xE1", "B\u1EA3o h\xE0nh"],
      isVisible: true,
      seo: {
        seoTitle: `${cat.name} Ch\xEDnh H\xE3ng | GPA Tools`,
        metaDescription: cat.description,
        slug: cat.id,
        canonicalUrl: `/${cat.id}`,
        metaRobots: "index,follow",
        focusKeywords: [cat.name, cat.shortName],
        ogTitle: `${cat.name} \u2014 GPA Tools`,
        ogDescription: cat.description,
        ogImage: "",
        imageAlt: cat.name,
        schemaType: "CollectionPage"
      },
      updatedAt: now
    });
    const subNames = Array.from(
      new Set(products.filter((p) => p.categoryId === cat.id).map((p) => p.subCategory))
    );
    subNames.forEach((sub, sIdx) => {
      const subSlug = toSlug(sub);
      categories.push({
        id: `${cat.id}__${subSlug}`,
        name: sub,
        slug: subSlug,
        parentId: cat.id,
        level: 2,
        sortOrder: sIdx + 1,
        description: `Thi\u1EBFt b\u1ECB thu\u1ED9c nh\xF3m ${sub} trong danh m\u1EE5c ${cat.name}.`,
        attributeFilters: ["Th\u01B0\u01A1ng hi\u1EC7u", "Kho\u1EA3ng gi\xE1"],
        isVisible: true,
        seo: {
          seoTitle: `${sub} \u2014 ${cat.name} | GPA Tools`,
          metaDescription: `Mua ${sub} ch\xEDnh h\xE3ng t\u1EA1i GPA Tools.`,
          slug: subSlug,
          canonicalUrl: `/${cat.id}/${subSlug}`,
          metaRobots: "index,follow",
          focusKeywords: [sub, cat.shortName],
          ogTitle: sub,
          ogDescription: `Mua ${sub} ch\xEDnh h\xE3ng t\u1EA1i GPA Tools.`,
          ogImage: "",
          imageAlt: sub,
          schemaType: "CollectionPage"
        },
        updatedAt: now
      });
    });
  });
  const allBrandNames = Array.from(
    /* @__PURE__ */ new Set([...FEATURED_8_BRANDS, ...products.map((p) => p.brand)])
  );
  const originMap = {
    Makita: { mfg: "Makita Corporation", origin: "Nh\u1EADt B\u1EA3n" },
    Bosch: { mfg: "Robert Bosch GmbH", origin: "\u0110\u1EE9c" },
    Milwaukee: { mfg: "Milwaukee Tool (TTI)", origin: "M\u1EF9" },
    DeWalt: { mfg: "Stanley Black & Decker", origin: "M\u1EF9" },
    Total: { mfg: "Total Tools Co., Pte", origin: "Trung Qu\u1ED1c (Ti\xEAu chu\u1EA9n qu\u1ED1c t\u1EBF)" },
    DCK: { mfg: "Dongcheng Group", origin: "Trung Qu\u1ED1c" },
    Dekton: { mfg: "Dekton Industrial", origin: "C\xF4ng ngh\u1EC7 \u0110\u1EE9c" },
    Hukan: { mfg: "Hukan Power Tools", origin: "Trung Qu\u1ED1c" },
    Jasic: { mfg: "Shenzhen Jasic Technology", origin: "Trung Qu\u1ED1c" },
    Stanley: { mfg: "Stanley Black & Decker", origin: "M\u1EF9" },
    Nikawa: { mfg: "Nikawa Industry", origin: "Nh\u1EADt B\u1EA3n" },
    Akuza: { mfg: "Akuza Precision", origin: "Nh\u1EADt B\u1EA3n" }
  };
  const brands = allBrandNames.map((name, idx) => {
    const slug = toSlug(name);
    const meta = originMap[name] ?? { mfg: `${name} Official`, origin: "Ch\xEDnh h\xE3ng" };
    const brandGroups = Array.from(
      new Set(products.filter((p) => p.brand === name).map((p) => p.subCategory))
    );
    return {
      id: `brand-${slug}`,
      name,
      slug,
      manufacturer: meta.mfg,
      origin: meta.origin,
      collections: ["D\xF2ng c\xF4ng tr\xECnh", "D\xF2ng gia \u0111\xECnh & DIY"],
      productGroups: brandGroups,
      description: `Ph\xE2n ph\u1ED1i ch\xEDnh h\xE3ng thi\u1EBFt b\u1ECB ${name} (${meta.origin}) t\u1EA1i GPA Tools.`,
      isFeatured: FEATURED_8_BRANDS.includes(name),
      sortOrder: idx + 1,
      seo: {
        seoTitle: `Th\u01B0\u01A1ng hi\u1EC7u ${name} Ch\xEDnh H\xE3ng | GPA Tools`,
        metaDescription: `Danh m\u1EE5c thi\u1EBFt b\u1ECB ${name} ch\xEDnh h\xE3ng b\u1EA3o h\xE0nh \u0111i\u1EC7n t\u1EED t\u1EA1i GPA Tools.`,
        slug,
        canonicalUrl: `/mua-sam-theo-thuong-hieu/${slug}`,
        metaRobots: "index,follow",
        focusKeywords: [name, `m\xE1y ${name}`],
        ogTitle: `${name} Ch\xEDnh H\xE3ng \u2014 GPA Tools`,
        ogDescription: `Mua thi\u1EBFt b\u1ECB ${name} ch\xEDnh h\xE3ng t\u1EA1i GPA Tools.`,
        ogImage: "",
        imageAlt: name,
        schemaType: "CollectionPage"
      },
      updatedAt: now
    };
  });
  const customers = [
    {
      id: "cust-01",
      name: "Nguy\u1EC5n V\u0103n H\xF9ng",
      phone: "0908123456",
      email: "hung.nguyen@example.com",
      address: "142 L\xFD Th\u01B0\u1EDDng Ki\u1EC7t, Ph\u01B0\u1EDDng 7, Qu\u1EADn 10, TP. H\u1ED3 Ch\xED Minh",
      group: "loyal",
      totalOrders: 3,
      totalSpent: 1147e4,
      avgOrderValue: 3823333,
      loyaltyPoints: 1140,
      careLogs: [
        {
          id: "care-1",
          at: daysAgo(3),
          staffName: "Nh\xE2n vi\xEAn CSKH (Demo)",
          channel: "phone",
          summary: "X\xE1c nh\u1EADn b\u1EA3o h\xE0nh \u0111i\u1EC7n t\u1EED m\xE1y khoan M18 FPD3."
        }
      ],
      internalNote: "Kh\xE1ch quen c\xF4ng tr\xECnh d\xE2n d\u1EE5ng Q.10.",
      createdAt: daysAgo(40),
      lastOrderAt: daysAgo(2),
      isDemoData: true
    },
    {
      id: "cust-02",
      name: "C\xF4ng ty TNHH C\u01A1 Kh\xED Minh Ph\xE1t",
      phone: "0919223344",
      email: "muahang@minhphat-demo.vn",
      address: "KCN T\xE2n B\xECnh, Qu\u1EADn T\xE2n Ph\xFA, TP. H\u1ED3 Ch\xED Minh",
      group: "enterprise",
      companyName: "C\xF4ng ty TNHH C\u01A1 Kh\xED Minh Ph\xE1t",
      taxCode: "0312345678",
      totalOrders: 2,
      totalSpent: 158e5,
      avgOrderValue: 79e5,
      loyaltyPoints: 1580,
      careLogs: [
        {
          id: "care-2",
          at: daysAgo(5),
          staffName: "Kinh doanh B2B (Demo)",
          channel: "zalo",
          summary: "G\u1EEDi b\xE1o gi\xE1 VAT l\xF4 m\xE1y h\xE0n v\xE0 m\xE1y m\xE0i g\xF3c."
        }
      ],
      internalNote: "Y\xEAu c\u1EA7u xu\u1EA5t h\xF3a \u0111\u01A1n VAT \u0111i\u1EC7n t\u1EED m\u1ED7i \u0111\u01A1n.",
      createdAt: daysAgo(30),
      lastOrderAt: daysAgo(1),
      isDemoData: true
    },
    {
      id: "cust-03",
      name: "Tr\u1EA7n Qu\u1ED1c B\u1EA3o",
      phone: "0977554433",
      email: "quocbao.tho@example.com",
      address: "28 Nguy\u1EC5n V\u0103n C\u1EEB, Ninh Ki\u1EC1u, C\u1EA7n Th\u01A1",
      group: "retail",
      totalOrders: 1,
      totalSpent: 289e4,
      avgOrderValue: 289e4,
      loyaltyPoints: 289,
      careLogs: [],
      internalNote: "",
      createdAt: daysAgo(10),
      lastOrderAt: daysAgo(6),
      isDemoData: true
    }
  ];
  const p0 = products[0];
  const p1 = products[1] ?? products[0];
  const p2 = products[2] ?? products[0];
  const p3 = products[3] ?? products[0];
  const orders = [
    {
      id: "ord-demo-1",
      orderCode: "VL-260891",
      createdAt: daysAgo(0),
      updatedAt: now,
      customerId: "cust-01",
      customerName: "Nguy\u1EC5n V\u0103n H\xF9ng",
      customerPhone: "0908123456",
      customerEmail: "hung.nguyen@example.com",
      shippingAddress: "142 L\xFD Th\u01B0\u1EDDng Ki\u1EC7t, Ph\u01B0\u1EDDng 7, Qu\u1EADn 10, TP. H\u1ED3 Ch\xED Minh",
      items: [
        {
          productId: p0.id,
          productName: p0.name,
          variantLabel: p0.variants[0]?.label ?? "Ti\xEAu chu\u1EA9n",
          sku: p0.variants[0]?.sku ?? p0.sku,
          quantity: 1,
          unitPrice: p0.price,
          unitCost: p0.costPrice,
          warrantyMonths: p0.warrantyMonths
        }
      ],
      discountAmount: 0,
      shippingFee: 0,
      shippingCostByStore: 32e3,
      subtotal: p0.price,
      total: p0.price,
      paymentMethod: "cod",
      paymentStatus: "pending_reconcile",
      orderStatus: "confirmed",
      deliveryStatus: "\u0110ang chu\u1EA9n b\u1ECB \u0111\xF3ng g\xF3i",
      internalNote: "Giao gi\u1EDD h\xE0nh ch\xEDnh, g\u1ECDi tr\u01B0\u1EDBc 15 ph\xFAt",
      history: [
        {
          id: "h-1",
          at: daysAgo(0),
          actorName: "H\u1EC7 th\u1ED1ng (Demo)",
          toStatus: "new",
          note: "\u0110\u01A1n h\xE0ng m\u1EDBi t\u1EA1o t\u1EEB storefront m\u1EABu"
        },
        {
          id: "h-2",
          at: daysAgo(0),
          actorName: "Qu\u1EA3n l\xFD \u0111\u01A1n (Demo)",
          fromStatus: "new",
          toStatus: "confirmed",
          note: "\u0110\xE3 x\xE1c nh\u1EADn qua \u0111i\u1EC7n tho\u1EA1i"
        }
      ],
      isDemoData: true
    },
    {
      id: "ord-demo-2",
      orderCode: "GPA-261004",
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
      customerId: "cust-02",
      customerName: "C\xF4ng ty TNHH C\u01A1 Kh\xED Minh Ph\xE1t",
      customerPhone: "0919223344",
      customerEmail: "muahang@minhphat-demo.vn",
      shippingAddress: "KCN T\xE2n B\xECnh, Qu\u1EADn T\xE2n Ph\xFA, TP. H\u1ED3 Ch\xED Minh",
      items: [
        {
          productId: p1.id,
          productName: p1.name,
          variantLabel: p1.variants[0]?.label ?? "Ti\xEAu chu\u1EA9n",
          sku: p1.variants[0]?.sku ?? p1.sku,
          quantity: 2,
          unitPrice: p1.price,
          unitCost: p1.costPrice,
          warrantyMonths: p1.warrantyMonths
        },
        {
          productId: p2.id,
          productName: p2.name,
          variantLabel: p2.variants[0]?.label ?? "Ti\xEAu chu\u1EA9n",
          sku: p2.variants[0]?.sku ?? p2.sku,
          quantity: 1,
          unitPrice: p2.price,
          unitCost: p2.costPrice,
          warrantyMonths: p2.warrantyMonths
        }
      ],
      couponCode: "GPA500K",
      discountAmount: 5e5,
      shippingFee: 0,
      shippingCostByStore: 65e3,
      subtotal: p1.price * 2 + p2.price,
      total: p1.price * 2 + p2.price - 5e5,
      paymentMethod: "bank_transfer",
      paymentStatus: "paid",
      orderStatus: "completed",
      deliveryStatus: "\u0110\xE3 giao v\xE0 k\xFD nh\u1EADn bi\xEAn b\u1EA3n",
      internalNote: "\u0110\xE3 xu\u1EA5t h\xF3a \u0111\u01A1n VAT",
      history: [
        {
          id: "h-3",
          at: daysAgo(1),
          actorName: "K\u1EBF to\xE1n (Demo)",
          fromStatus: "delivered",
          toStatus: "completed",
          note: "\u0110\xE3 nh\u1EADn chuy\u1EC3n kho\u1EA3n \u0111\u1EE7"
        }
      ],
      isDemoData: true
    },
    {
      id: "ord-demo-3",
      orderCode: "GPA-260978",
      createdAt: daysAgo(4),
      updatedAt: daysAgo(3),
      customerId: "cust-03",
      customerName: "Tr\u1EA7n Qu\u1ED1c B\u1EA3o",
      customerPhone: "0977554433",
      shippingAddress: "28 Nguy\u1EC5n V\u0103n C\u1EEB, Ninh Ki\u1EC1u, C\u1EA7n Th\u01A1",
      items: [
        {
          productId: p3.id,
          productName: p3.name,
          variantLabel: p3.variants[0]?.label ?? "Ti\xEAu chu\u1EA9n",
          sku: p3.variants[0]?.sku ?? p3.sku,
          quantity: 1,
          unitPrice: p3.price,
          unitCost: p3.costPrice,
          warrantyMonths: p3.warrantyMonths
        }
      ],
      discountAmount: 0,
      shippingFee: 35e3,
      shippingCostByStore: 45e3,
      subtotal: p3.price,
      total: p3.price + 35e3,
      paymentMethod: "gateway",
      paymentStatus: "paid",
      orderStatus: "shipping",
      deliveryStatus: "\u0110ang trung chuy\u1EC3n t\u1EDBi kho C\u1EA7n Th\u01A1",
      internalNote: "",
      history: [
        {
          id: "h-4",
          at: daysAgo(3),
          actorName: "Kho v\u1EADn (Demo)",
          fromStatus: "preparing",
          toStatus: "shipping",
          note: "\u0110\xE3 b\xE0n giao \u0111\u01A1n v\u1ECB v\u1EADn chuy\u1EC3n"
        }
      ],
      isDemoData: true
    },
    {
      id: "ord-demo-4",
      orderCode: "GPA-260912",
      createdAt: daysAgo(9),
      updatedAt: daysAgo(8),
      customerId: "cust-01",
      customerName: "Nguy\u1EC5n V\u0103n H\xF9ng",
      customerPhone: "0908123456",
      shippingAddress: "142 L\xFD Th\u01B0\u1EDDng Ki\u1EC7t, Qu\u1EADn 10, TP. H\u1ED3 Ch\xED Minh",
      items: [
        {
          productId: p2.id,
          productName: p2.name,
          variantLabel: p2.variants[0]?.label ?? "Ti\xEAu chu\u1EA9n",
          sku: p2.variants[0]?.sku ?? p2.sku,
          quantity: 1,
          unitPrice: p2.price,
          unitCost: p2.costPrice,
          warrantyMonths: p2.warrantyMonths
        }
      ],
      discountAmount: 0,
      shippingFee: 0,
      shippingCostByStore: 25e3,
      subtotal: p2.price,
      total: p2.price,
      paymentMethod: "cash",
      paymentStatus: "refunded",
      orderStatus: "refunded",
      deliveryStatus: "\u0110\xE3 ho\xE0n h\xE0ng v\u1EC1 kho",
      internalNote: "Kh\xE1ch \u0111\u1ED5i sang model c\xF4ng su\u1EA5t l\u1EDBn h\u01A1n",
      refundAmount: p2.price,
      history: [
        {
          id: "h-5",
          at: daysAgo(8),
          actorName: "Qu\u1EA3n l\xFD c\u1EEDa h\xE0ng (Demo)",
          fromStatus: "return_requested",
          toStatus: "refunded",
          note: "\u0110\xE3 ki\u1EC3m tra nguy\xEAn v\u1EB9n v\xE0 ho\xE0n ti\u1EC1n m\u1EB7t"
        }
      ],
      isDemoData: true
    },
    {
      id: "ord-demo-5",
      orderCode: "GPA-260855",
      createdAt: daysAgo(15),
      updatedAt: daysAgo(15),
      customerId: "cust-03",
      customerName: "Tr\u1EA7n Qu\u1ED1c B\u1EA3o",
      customerPhone: "0977554433",
      shippingAddress: "28 Nguy\u1EC5n V\u0103n C\u1EEB, C\u1EA7n Th\u01A1",
      items: [
        {
          productId: p1.id,
          productName: p1.name,
          variantLabel: p1.variants[0]?.label ?? "Ti\xEAu chu\u1EA9n",
          sku: p1.variants[0]?.sku ?? p1.sku,
          quantity: 1,
          unitPrice: p1.price,
          unitCost: p1.costPrice,
          warrantyMonths: p1.warrantyMonths
        }
      ],
      discountAmount: 0,
      shippingFee: 35e3,
      shippingCostByStore: 35e3,
      subtotal: p1.price,
      total: p1.price + 35e3,
      paymentMethod: "cod",
      paymentStatus: "unpaid",
      orderStatus: "cancelled",
      deliveryStatus: "H\u1EE7y tr\u01B0\u1EDBc khi xu\u1EA5t kho",
      internalNote: "Kh\xE1ch h\u1EB9n \u0111\u1EB7t l\u1EA1i \u0111\u1EA7u th\xE1ng sau",
      history: [
        {
          id: "h-6",
          at: daysAgo(15),
          actorName: "B\xE1n h\xE0ng (Demo)",
          fromStatus: "pending_confirm",
          toStatus: "cancelled",
          note: "Kh\xE1ch b\xE1o h\u1EE7y \u0111\u01A1n"
        }
      ],
      isDemoData: true
    }
  ];
  const suppliers = [
    {
      id: "sup-01",
      name: "C\xF4ng ty Ph\xE2n ph\u1ED1i Thi\u1EBFt b\u1ECB C\xF4ng nghi\u1EC7p \xC1 Ch\xE2u",
      contactName: "Anh Ho\xE0ng Nam",
      phone: "02838123456",
      email: "sales@achau-tools.demo.vn",
      address: "Khu C\xF4ng Nghi\u1EC7p S\xF3ng Th\u1EA7n, B\xECnh D\u01B0\u01A1ng",
      note: "Nh\xE0 cung c\u1EA5p ch\xEDnh h\xE3ng Makita, Bosch, Milwaukee"
    },
    {
      id: "sup-02",
      name: "T\u1ED5ng kho D\u1EE5ng c\u1EE5 C\u1EA7m tay & H\xE0n \u0110i\u1EC7n Mi\u1EC1n Nam",
      contactName: "Ch\u1ECB Thu H\xE0",
      phone: "02839654321",
      email: "kho@miennamtools.demo.vn",
      address: "Qu\u1EADn B\xECnh T\xE2n, TP. H\u1ED3 Ch\xED Minh",
      note: "Chuy\xEAn Total, Dekton, Hukan, DCK, Jasic"
    }
  ];
  const inventorySlips = [
    {
      id: "slip-1",
      slipCode: "PN-261101",
      type: "stock_in",
      productId: p0.id,
      productName: p0.name,
      sku: p0.sku,
      quantityChange: 20,
      previousStock: Math.max(0, p0.stockQuantity - 20),
      newStock: p0.stockQuantity,
      unitCost: p0.costPrice,
      supplierId: "sup-01",
      supplierName: suppliers[0].name,
      reason: "Nh\u1EADp h\xE0ng \u0111\u1ECBnh k\u1EF3 \u0111\u1EA7u th\xE1ng (D\u1EEF li\u1EC7u demo)",
      performedBy: "Th\u1EE7 kho GPA (Demo)",
      performedAt: daysAgo(7),
      isDemoData: true
    },
    {
      id: "slip-2",
      slipCode: "PX-261108",
      type: "stock_out",
      productId: p1.id,
      productName: p1.name,
      sku: p1.sku,
      quantityChange: -2,
      previousStock: p1.stockQuantity + 2,
      newStock: p1.stockQuantity,
      unitCost: p1.costPrice,
      reason: "Xu\u1EA5t b\xE1n \u0111\u01A1n h\xE0ng #GPA-261004",
      performedBy: "Kho v\u1EADn GPA (Demo)",
      performedAt: daysAgo(1),
      isDemoData: true
    }
  ];
  const coupons = [
    {
      id: "cp-01",
      code: "GPA500K",
      name: "Gi\u1EA3m 500.000\u0111 cho \u0111\u01A1n c\xF4ng tr\xECnh t\u1EEB 6 tri\u1EC7u",
      discountType: "fixed",
      discountValue: 5e5,
      minOrderValue: 6e6,
      usageLimit: 100,
      usedCount: 14,
      scope: "all",
      targetIds: [],
      startAt: daysAgo(15),
      endAt: daysAgo(-30),
      isActive: true,
      isDemoData: true
    },
    {
      id: "cp-02",
      code: "PIN10",
      name: "\u01AFu \u0111\xE3i 10% d\u1EE5ng c\u1EE5 d\xF9ng Pin",
      discountType: "percent",
      discountValue: 10,
      minOrderValue: 15e5,
      usageLimit: 200,
      usedCount: 31,
      scope: "category",
      targetIds: ["dung-cu-dung-pin"],
      startAt: daysAgo(10),
      endAt: daysAgo(-20),
      isActive: true,
      isDemoData: true
    }
  ];
  const campaigns = [
    {
      id: "cmp-01",
      name: "Tu\u1EA7n l\u1EC5 M\xE1y Khoan & D\u1EE5ng c\u1EE5 Pin 18V/21V",
      bannerTitle: "FLASH SALE H\xD4M NAY: Gi\u1EA3m \u0111\u1EBFn 20% b\u1ED9 m\xE1y d\xF9ng Pin",
      scopeLabel: "Danh m\u1EE5c D\u1EE5ng c\u1EE5 d\xF9ng pin",
      startAt: daysAgo(5),
      endAt: daysAgo(-15),
      isActive: true,
      isDemoData: true
    }
  ];
  const reviews = [
    {
      id: "rev-01",
      productId: p0.id,
      productName: p0.name,
      customerName: "Nguy\u1EC5n V\u0103n H\xF9ng",
      rating: 5,
      comment: "M\xE1y c\u1EA7m ch\u1EAFc tay, khoan t\u01B0\u1EDDng b\xEA t\xF4ng r\u1EA5t ng\u1ECDt, giao h\xE0ng \u0111\xFAng 2 ti\u1EBFng.",
      status: "approved",
      createdAt: daysAgo(2),
      isDemoData: true
    },
    {
      id: "rev-02",
      productId: p1.id,
      productName: p1.name,
      customerName: "L\xEA Minh Tu\u1EA5n",
      rating: 4,
      comment: "M\xE1y ch\u1EA1y \xEAm, \u0111\xF3ng g\xF3i c\u1EA9n th\u1EADn, ch\u1EDD d\xF9ng th\xEAm th\u1EDDi gian.",
      status: "pending",
      createdAt: daysAgo(1),
      isDemoData: true
    }
  ];
  const contentBlocks = [
    {
      id: "cnt-promo-top",
      type: "header",
      title: "Thanh th\xF4ng b\xE1o Flash Sale \u0111\u1EA7u trang",
      position: "Header Top Strip",
      sortOrder: 1,
      isVisible: true,
      summary: "Gi\u1EA3m \u0111\u1EBFn 20% b\u1ED9 m\xE1y d\xF9ng Pin & Mi\u1EC5n ph\xED v\u1EADn chuy\u1EC3n \u0111\u01A1n t\u1EEB 1.500.000\u0111",
      bodyText: "FLASH SALE H\xD4M NAY: Gi\u1EA3m \u0111\u1EBFn 20% b\u1ED9 m\xE1y d\xF9ng Pin & Mi\u1EC5n ph\xED v\u1EADn chuy\u1EC3n to\xE0n qu\u1ED1c \u0111\u01A1n t\u1EEB 1.500.000\u20AB",
      ctaLabel: "Xem \u01B0u \u0111\xE3i",
      linkUrl: "/deal-hoi-hom-nay",
      updatedAt: now,
      updatedBy: "H\u1EC7 th\u1ED1ng"
    },
    {
      id: "cnt-hero-main",
      type: "hero_banner",
      title: "Banner ch\xEDnh Workshop GPA Tools",
      position: "Hero Showcase",
      sortOrder: 2,
      isVisible: true,
      summary: "Thi\u1EBFt b\u1ECB c\xF4ng nghi\u1EC7p & D\u1EE5ng c\u1EE5 c\u1EA7m tay ch\xEDnh h\xE3ng",
      bodyText: "Chuy\xEAn cung c\u1EA5p m\xE1y khoan, m\xE1y h\xE0n, laser, m\xE1y r\u1EEDa \xE1p l\u1EF1c ch\xEDnh h\xE3ng Makita, Milwaukee, Bosch, DeWalt, Dekton.",
      imageUrl: "/assets/images/hero_power_tools_workshop_1796048679878.jpg",
      ctaLabel: "Kh\xE1m ph\xE1 ngay",
      linkUrl: "/dung-cu-dung-pin",
      updatedAt: now,
      updatedBy: "H\u1EC7 th\u1ED1ng"
    },
    {
      id: "cnt-page-warranty",
      type: "page_warranty",
      title: "Ch\xEDnh s\xE1ch b\u1EA3o h\xE0nh \u0111i\u1EC7n t\u1EED & \u0110\u1ED5i m\u1EDBi 15 ng\xE0y",
      position: "Trang ch\xEDnh s\xE1ch",
      sortOrder: 3,
      isVisible: true,
      summary: "\u0110\u1ED5i m\u1EDBi t\u1EADn n\u01A1i trong 15 ng\xE0y n\u1EBFu l\u1ED7i k\u1EF9 thu\u1EADt, b\u1EA3o h\xE0nh \u0111i\u1EC7n t\u1EED theo S\u0110T.",
      bodyText: "Kh\xE1ch h\xE0ng t\u1EA1i GPA Tools \u0111\u01B0\u1EE3c b\u1EA3o h\xE0nh ch\xEDnh h\xE3ng 6\u201336 th\xE1ng theo t\u1EEBng d\xF2ng thi\u1EBFt b\u1ECB. Ch\u1EC9 c\u1EA7n \u0111\u1ECDc s\u1ED1 \u0111i\u1EC7n tho\u1EA1i ho\u1EB7c m\xE3 \u0111\u01A1n h\xE0ng \u0111\u1EC3 tra c\u1EE9u.",
      linkUrl: "/chinh-sach-bao-hanh",
      updatedAt: now,
      updatedBy: "H\u1EC7 th\u1ED1ng"
    },
    {
      id: "cnt-page-shipping",
      type: "page_shipping",
      title: "Ch\xEDnh s\xE1ch giao h\xE0ng to\xE0n qu\u1ED1c 2 gi\u1EDD n\u1ED9i th\xE0nh",
      position: "Trang ch\xEDnh s\xE1ch",
      sortOrder: 4,
      isVisible: true,
      summary: "Mi\u1EC5n ph\xED v\u1EADn chuy\u1EC3n cho \u0111\u01A1n t\u1EEB 1.500.000\u0111. Ki\u1EC3m tra h\xE0ng tr\u01B0\u1EDBc khi thanh to\xE1n.",
      bodyText: "H\u1ED7 tr\u1EE3 giao nhanh 2h t\u1EA1i TP.HCM v\xE0 g\u1EEDi chuy\u1EC3n ph\xE1t to\xE0n qu\u1ED1c 63 t\u1EC9nh th\xE0nh.",
      linkUrl: "/chinh-sach-van-chuyen",
      updatedAt: now,
      updatedBy: "H\u1EC7 th\u1ED1ng"
    }
  ];
  const seoConfig = {
    siteName: "GPA Tools (Gia Ph\xFAc \xC2n)",
    siteUrl: "https://gpa-tools-ecommerce.vercel.app",
    titleTemplate: "%s | GPA Tools \u2014 C\xF4ng C\u1EE5 & Thi\u1EBFt B\u1ECB K\u1EF9 Thu\u1EADt Ch\xEDnh H\xE3ng",
    defaultDescription: "GPA (Gia Ph\xFAc \xC2n) Tools chuy\xEAn cung c\u1EA5p m\xE1y khoan, m\xE1y m\xE0i, thi\u1EBFt b\u1ECB \u0111o l\u01B0\u1EDDng laser, m\xE1y r\u1EEDa xe v\xE0 d\u1EE5ng c\u1EE5 c\u1EA7m tay ch\xEDnh h\xE3ng.",
    defaultOgImage: "/assets/images/hero_power_tools_workshop_1796048679878.jpg",
    twitterHandle: "@gpatools_vn",
    googleSiteVerification: "",
    robotsTxt: `User-agent: *
Allow: /
Disallow: /admin
Sitemap: https://gpa-tools-ecommerce.vercel.app/sitemap.xml`,
    sitemapEnabled: true,
    gscConnected: false,
    gscPropertyUrl: "",
    lastSitemapGeneratedAt: now,
    organizationSchema: {
      legalName: "C\xF4ng Ty TNHH Thi\u1EBFt B\u1ECB K\u1EF9 Thu\u1EADt Gia Ph\xFAc \xC2n (GPA Tools)",
      hotline: "1800-6868",
      address: "TP. H\u1ED3 Ch\xED Minh \u2014 Giao nhanh to\xE0n qu\u1ED1c",
      priceRange: "250.000\u20AB - 25.000.000\u20AB"
    },
    savedKeywords: [
      "m\xE1y khoan pin ch\xEDnh h\xE3ng",
      "m\xE1y m\xE0i g\xF3c gi\xE1 t\u1ED1t",
      "m\xE1y c\xE2n b\u1EB1ng laser 12 tia",
      "m\xE1y r\u1EEDa xe cao \xE1p gia \u0111\xECnh",
      "d\u1EE5ng c\u1EE5 c\u1EA7m tay makita milwaukee bosch"
    ]
  };
  const seoRedirects = [
    {
      id: "red-1",
      fromPath: "/may-khoan",
      toPath: "/dung-cu-dung-pin",
      statusCode: 301,
      isActive: true,
      createdAt: daysAgo(12)
    }
  ];
  const expenses = [
    {
      id: "exp-1",
      date: daysAgo(2),
      category: "ads",
      title: "Chi ph\xED qu\u1EA3ng c\xE1o t\xECm ki\u1EBFm nh\xF3m M\xE1y khoan Pin (Demo)",
      amount: 12e5,
      note: "S\u1ED1 li\u1EC7u m\u1EABu \u0111\u1EC3 \u0111\u1ED1i chi\u1EBFu c\xF4ng th\u1EE9c t\xEDnh l\u1EE3i nhu\u1EADn \u01B0\u1EDBc t\xEDnh",
      createdBy: "K\u1EBF to\xE1n (Demo)",
      isDemoData: true
    },
    {
      id: "exp-2",
      date: daysAgo(5),
      category: "operating",
      title: "V\u1EADt t\u01B0 \u0111\xF3ng g\xF3i, th\xF9ng carton, b\u0103ng keo (Demo)",
      amount: 45e4,
      createdBy: "Th\u1EE7 kho (Demo)",
      isDemoData: true
    }
  ];
  const settings = {
    storeName: "GPA Tools (Gia Ph\xFAc \xC2n)",
    tagline: "C\xF4ng C\u1EE5 & Thi\u1EBFt B\u1ECB K\u1EF9 Thu\u1EADt Ch\xEDnh H\xE3ng",
    logoUrl: "/assets/aistudio/Thi_t_k__ch_a_c__t_n_08ed3828.png",
    address: "TP. H\u1ED3 Ch\xED Minh \u2014 H\u1EC7 th\u1ED1ng ph\xE2n ph\u1ED1i to\xE0n qu\u1ED1c 63 t\u1EC9nh th\xE0nh",
    phone: "1800-6868",
    email: "cskh@gpatools.vn",
    hotline: "1800-6868",
    socialFacebook: "https://facebook.com",
    socialZalo: "https://zalo.me",
    socialTiktok: "https://tiktok.com",
    socialYoutube: "https://youtube.com",
    currency: "VND",
    dateFormat: "DD/MM/YYYY",
    timezone: "Asia/Ho_Chi_Minh",
    vatRatePercent: 8,
    freeShippingThreshold: 15e5,
    defaultShippingFee: 35e3,
    enableCod: true,
    enableBankTransfer: true,
    enablePaymentGateway: false,
    notifyNewOrderEmail: true,
    notifyLowStock: true,
    warrantyPolicySummary: "\u0110\u1ED5i m\u1EDBi t\u1EADn n\u01A1i trong 15 ng\xE0y n\u1EBFu l\u1ED7i k\u1EF9 thu\u1EADt, b\u1EA3o h\xE0nh \u0111i\u1EC7n t\u1EED ch\xEDnh h\xE3ng.",
    returnPolicyDays: 15,
    maintenanceMode: false,
    updatedAt: now
  };
  const activityLogs = [
    {
      id: "log-init",
      at: now,
      actorId: "system",
      actorName: "H\u1EC7 th\u1ED1ng kh\u1EDFi t\u1EA1o",
      actorRole: "super_admin",
      action: "INIT_DATABASE",
      module: "settings",
      detail: `Kh\u1EDFi t\u1EA1o c\u01A1 s\u1EDF d\u1EEF li\u1EC7u Admin v\u1EDBi ${products.length} s\u1EA3n ph\u1EA9m th\u1EF1c t\u1EBF t\u1EEB catalog v\xE0 b\u1ED9 d\u1EEF li\u1EC7u v\u1EADn h\xE0nh minh h\u1ECDa.`,
      severity: "info"
    }
  ];
  return {
    version: 1,
    superAdminClaimed: false,
    employees: [],
    products,
    categories,
    brands,
    orders,
    customers,
    suppliers,
    inventorySlips,
    coupons,
    campaigns,
    reviews,
    contentBlocks,
    banners: createInitialBanners(now),
    articles: createInitialArticles(products, now),
    videoReviews: createInitialVideoReviews(products, now),
    seoConfig,
    seoRedirects,
    seoPlans: [],
    expenses,
    analyticsConfig: {
      ga4MeasurementId: "",
      ga4Connected: false,
      gscConnected: false,
      gtmContainerId: "",
      gtmConnected: false
    },
    activityLogs,
    settings
  };
}

// admin_page/server/adminStore.ts
var __filename = fileURLToPath(import.meta.url);
var __dirname = path.dirname(__filename);
var DATA_DIR = path.basename(__dirname) === "server" ? path.resolve(__dirname, "../../.data") : path.resolve(__dirname, ".data");
var DB_FILE_PATH = path.join(DATA_DIR, "gpa-admin-db.json");
var UPLOADS_DIR = path.join(DATA_DIR, "uploads");
var memoryDb = null;
var writeQueue = Promise.resolve();
async function ensureDbLoaded() {
  if (memoryDb) return memoryDb;
  try {
    const raw = await fs.readFile(DB_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.version === "number" && Array.isArray(parsed.products)) {
      let migrated = false;
      if (!Array.isArray(parsed.banners)) {
        parsed.banners = createInitialBanners();
        migrated = true;
      }
      if (!Array.isArray(parsed.articles)) {
        parsed.articles = createInitialArticles(parsed.products);
        migrated = true;
      }
      if (!Array.isArray(parsed.videoReviews)) {
        parsed.videoReviews = createInitialVideoReviews(parsed.products);
        migrated = true;
      }
      if (!Array.isArray(parsed.seoPlans)) {
        parsed.seoPlans = [];
        migrated = true;
      }
      if (parsed.seoConfig && !parsed.seoConfig.siteUrl) {
        parsed.seoConfig.siteUrl = "https://gpa-tools-ecommerce.vercel.app";
        migrated = true;
      }
      memoryDb = parsed;
      if (migrated) {
        await persistDb(memoryDb);
      }
      return memoryDb;
    }
  } catch {
  }
  memoryDb = createInitialAdminDatabase();
  await persistDb(memoryDb);
  return memoryDb;
}
async function persistDb(db) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tempPath = `${DB_FILE_PATH}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, JSON.stringify(db, null, 2), "utf8");
  await fs.rename(tempPath, DB_FILE_PATH);
}
async function getDb() {
  return ensureDbLoaded();
}
async function mutateDb(mutator) {
  let result;
  writeQueue = writeQueue.then(async () => {
    const db = await ensureDbLoaded();
    result = await mutator(db);
    await persistDb(db);
  });
  await writeQueue;
  return result;
}
function appendActivityLog(db, entry) {
  const logItem = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: (/* @__PURE__ */ new Date()).toISOString(),
    actorId: entry.actorId,
    actorName: entry.actorName,
    actorRole: entry.actorRole,
    action: entry.action,
    module: entry.module,
    targetId: entry.targetId,
    targetLabel: entry.targetLabel,
    detail: entry.detail,
    severity: entry.severity ?? "info"
  };
  db.activityLogs.unshift(logItem);
  if (db.activityLogs.length > 500) {
    db.activityLogs = db.activityLogs.slice(0, 500);
  }
}
async function restoreDbFromBackup(backup) {
  writeQueue = writeQueue.then(async () => {
    memoryDb = backup;
    await persistDb(memoryDb);
  });
  await writeQueue;
}

// admin_page/server/adminAuth.ts
var SESSION_TTL_MS = 8 * 60 * 60 * 1e3;
var RUNTIME_FALLBACK_SECRET = crypto.randomBytes(32).toString("hex");
function getSessionSecret() {
  const configured = process.env.ADMIN_SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : RUNTIME_FALLBACK_SECRET;
}
function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plainPassword, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}
function verifyPassword(plainPassword, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derived = crypto.scryptSync(plainPassword, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}
function signAdminToken(payload) {
  const fullPayload = {
    ...payload,
    exp: Date.now() + SESSION_TTL_MS
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
function verifyAdminToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;
  const expectedSig = crypto.createHmac("sha256", getSessionSecret()).update(encoded).digest("base64url");
  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!parsed || typeof parsed.sub !== "string" || typeof parsed.exp !== "number") {
      return null;
    }
    if (Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
function getEnvBootstrapPasscode() {
  const val = process.env.ADMIN_BOOTSTRAP_PASSCODE?.trim();
  return val && val.length >= 6 ? val : null;
}
function timingSafeStringMatch(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}
function sanitizeEmployee(emp) {
  return {
    id: emp.id,
    name: emp.name,
    email: emp.email,
    phone: emp.phone,
    roleId: emp.roleId,
    customPermissions: emp.customPermissions,
    isActive: emp.isActive,
    lastLoginAt: emp.lastLoginAt,
    createdAt: emp.createdAt
  };
}
async function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Phi\xEAn \u0111\u0103ng nh\u1EADp Admin kh\xF4ng h\u1EE3p l\u1EC7 ho\u1EB7c \u0111\xE3 h\u1EBFt h\u1EA1n." });
    return;
  }
  const token = authHeader.slice("Bearer ".length).trim();
  const payload = verifyAdminToken(token);
  if (!payload) {
    res.status(401).json({ error: "Token x\xE1c th\u1EF1c kh\xF4ng h\u1EE3p l\u1EC7 ho\u1EB7c \u0111\xE3 h\u1EBFt h\u1EA1n." });
    return;
  }
  if (payload.isEnvSuperAdmin) {
    req.adminUser = {
      id: "env-super-admin",
      name: "Qu\u1EA3n tr\u1ECB vi\xEAn c\u1EA5p cao (Env)",
      email: "admin@gpatools.local",
      phone: "1800-6868",
      roleId: "super_admin",
      effectivePermissions: resolveEffectivePermissions("super_admin")
    };
    next();
    return;
  }
  const db = await getDb();
  const emp = db.employees.find((e) => e.id === payload.sub);
  if (!emp || !emp.isActive) {
    res.status(401).json({ error: "T\xE0i kho\u1EA3n nh\xE2n vi\xEAn \u0111\xE3 b\u1ECB kh\xF3a ho\u1EB7c kh\xF4ng t\u1ED3n t\u1EA1i." });
    return;
  }
  req.adminUser = {
    id: emp.id,
    name: emp.name,
    email: emp.email,
    phone: emp.phone,
    roleId: emp.roleId,
    effectivePermissions: resolveEffectivePermissions(emp.roleId, emp.customPermissions)
  };
  next();
}
function requirePermission(moduleId, action) {
  return (req, res, next) => {
    if (!req.adminUser) {
      res.status(401).json({ error: "Ch\u01B0a x\xE1c th\u1EF1c phi\xEAn qu\u1EA3n tr\u1ECB." });
      return;
    }
    if (!hasPermission(req.adminUser.effectivePermissions, moduleId, action)) {
      res.status(403).json({
        error: `B\u1EA1n kh\xF4ng c\xF3 quy\u1EC1n "${action}" tr\xEAn ph\xE2n h\u1EC7 "${moduleId}".`
      });
      return;
    }
    next();
  };
}

// admin_page/server/seoAnalyzer.ts
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
function buildArticleFallbackSeo(article) {
  return {
    seoTitle: `${article.title} | GPA Tools`.slice(0, 65),
    metaDescription: (article.summary || article.content[0] || article.title).slice(0, 160),
    slug: article.slug || toSlug(article.title),
    canonicalUrl: `/bai-viet/${article.slug || toSlug(article.title)}`,
    metaRobots: article.isPublished ? "index,follow" : "noindex,follow",
    focusKeywords: [article.tag || "c\u1EA9m nang k\u1EF9 thu\u1EADt", article.title.split(" ").slice(0, 4).join(" ")],
    ogTitle: article.title,
    ogDescription: (article.summary || article.title).slice(0, 160),
    ogImage: article.thumbnailUrl || "",
    imageAlt: article.title,
    schemaType: "Article"
  };
}
function evaluateSeoEntity(params) {
  const { entityType, id, name, subLabel, imageUrl, urlPath, isPublished, seo, slugValue } = params;
  const title = (seo.seoTitle || "").trim();
  const desc = (seo.metaDescription || "").trim();
  const focusKeywords = Array.isArray(seo.focusKeywords) ? seo.focusKeywords.map((k) => k.trim()).filter(Boolean) : [];
  const mainKw = normalizeTextVN(focusKeywords[0] || "");
  const slug = (seo.slug || slugValue || "").trim();
  const titleLengthOk = title.length >= 30 && title.length <= 65;
  const metaDescLengthOk = desc.length >= 110 && desc.length <= 165;
  const hasFocusKeywords = focusKeywords.length >= 2;
  const keywordInTitle = mainKw ? normalizeTextVN(title).includes(mainKw) : false;
  const keywordInSlug = /^[a-z0-9-]+$/.test(slug) && (mainKw ? slug.includes(toSlug(mainKw).slice(0, 12)) || slug.length >= 4 : true);
  const hasImageAlt = !imageUrl || Boolean((seo.imageAlt || "").trim());
  const hasOpenGraph = Boolean((seo.ogTitle || "").trim() && (seo.ogDescription || "").trim());
  let score = 0;
  if (titleLengthOk) score += 20;
  else if (title.length >= 15) score += 10;
  if (metaDescLengthOk) score += 20;
  else if (desc.length >= 50) score += 10;
  if (hasFocusKeywords) score += 15;
  else if (focusKeywords.length === 1) score += 8;
  if (keywordInTitle) score += 15;
  if (keywordInSlug) score += 10;
  if (hasImageAlt) score += 10;
  if (hasOpenGraph) score += 10;
  const issues = [];
  if (!title) issues.push("Thi\u1EBFu SEO Title");
  else if (title.length < 30) issues.push(`SEO Title ng\u1EAFn (${title.length}/30\u201360 k\xFD t\u1EF1)`);
  else if (title.length > 65) issues.push(`SEO Title d\xE0i (${title.length}/60 k\xFD t\u1EF1)`);
  if (!desc) issues.push("Thi\u1EBFu Meta Description");
  else if (desc.length < 110) issues.push(`Meta Description ng\u1EAFn (${desc.length}/120\u2013160 k\xFD t\u1EF1)`);
  else if (desc.length > 165) issues.push(`Meta Description d\xE0i (${desc.length}/160 k\xFD t\u1EF1)`);
  if (!hasFocusKeywords) issues.push("C\u1EA7n \xEDt nh\u1EA5t 2 t\u1EEB kh\xF3a m\u1EE5c ti\xEAu");
  if (mainKw && !keywordInTitle) issues.push(`T\u1EEB kh\xF3a ch\xEDnh "${focusKeywords[0]}" ch\u01B0a c\xF3 trong Title`);
  if (!/^[a-z0-9-]+$/.test(slug)) issues.push('Slug ch\u01B0a \u0111\xFAng chu\u1EA9n a-z, 0-9 v\xE0 d\u1EA5u "-"');
  if (!hasImageAlt) issues.push("Thi\u1EBFu th\u1EBB Alt \u1EA3nh");
  if (!hasOpenGraph) issues.push("Thi\u1EBFu th\u1EBB chia s\u1EBB OpenGraph (OG Title/Description)");
  const top6Readiness = score >= 85 ? "S\u1EB5n s\xE0ng Top 6" : score >= 60 ? "C\u1EA7n tinh ch\u1EC9nh" : "Y\u1EBFu";
  return {
    entityType,
    id,
    name,
    subLabel,
    imageUrl,
    urlPath,
    isPublished,
    seo: {
      ...seo,
      slug,
      focusKeywords
    },
    score,
    top6Readiness,
    issues,
    checks: {
      titleLengthOk,
      metaDescLengthOk,
      hasFocusKeywords,
      keywordInTitle,
      keywordInSlug,
      hasImageAlt,
      hasOpenGraph
    }
  };
}
function buildFullSeoAudit(db) {
  const entities = [];
  for (const p of db.products) {
    entities.push(
      evaluateSeoEntity({
        entityType: "product",
        id: p.id,
        name: p.name,
        subLabel: `${p.brand} \xB7 ${p.sku}`,
        imageUrl: p.imageUrl,
        urlPath: `/${toSlug(p.categoryId)}/${toSlug(p.subCategory || "san-pham")}/${toSlug(p.slug)}`,
        isPublished: p.isPublished,
        seo: p.seo,
        slugValue: p.slug
      })
    );
  }
  for (const c of db.categories) {
    entities.push(
      evaluateSeoEntity({
        entityType: "category",
        id: c.id,
        name: c.name,
        subLabel: `Danh m\u1EE5c c\u1EA5p ${c.level}`,
        imageUrl: c.imageUrl,
        urlPath: `/${c.slug}`,
        isPublished: c.isVisible,
        seo: c.seo,
        slugValue: c.slug
      })
    );
  }
  for (const b of db.brands) {
    entities.push(
      evaluateSeoEntity({
        entityType: "brand",
        id: b.id,
        name: b.name,
        subLabel: `Th\u01B0\u01A1ng hi\u1EC7u \xB7 ${b.origin}`,
        imageUrl: b.logoUrl,
        urlPath: `/mua-sam-theo-thuong-hieu/${b.slug}`,
        isPublished: true,
        seo: b.seo,
        slugValue: b.slug
      })
    );
  }
  for (const a of db.articles) {
    const articleSeo = a.seo ?? buildArticleFallbackSeo(a);
    entities.push(
      evaluateSeoEntity({
        entityType: "article",
        id: a.id,
        name: a.title,
        subLabel: a.category === "news" ? `Tin t\u1EE9c \xB7 ${a.tag}` : `Ki\u1EBFn th\u1EE9c \xB7 ${a.tag}`,
        imageUrl: a.thumbnailUrl,
        urlPath: `/bai-viet/${a.slug}`,
        isPublished: a.isPublished,
        seo: articleSeo,
        slugValue: a.slug
      })
    );
  }
  const titleMap = /* @__PURE__ */ new Map();
  const duplicateTitles = [];
  const missingDescriptions = [];
  const missingImageAlt = [];
  const invalidSlugs = [];
  for (const item of entities) {
    const t = item.seo.seoTitle.trim();
    if (t) {
      const list = titleMap.get(t) ?? [];
      list.push(item.name);
      titleMap.set(t, list);
    }
    if (!item.seo.metaDescription.trim()) {
      const typeLabel = item.entityType === "product" ? "S\u1EA3n ph\u1EA9m" : item.entityType === "category" ? "Danh m\u1EE5c" : item.entityType === "brand" ? "Th\u01B0\u01A1ng hi\u1EC7u" : "B\xE0i vi\u1EBFt";
      missingDescriptions.push({ id: item.id, name: item.name, type: typeLabel });
    }
    if (item.imageUrl && !item.seo.imageAlt.trim()) {
      missingImageAlt.push({ id: item.id, name: item.name });
    }
    if (!/^[a-z0-9-]+$/.test(item.seo.slug)) {
      invalidSlugs.push({ id: item.id, name: item.name, slug: item.seo.slug });
    }
  }
  for (const [title, targets] of titleMap.entries()) {
    if (targets.length > 1) {
      duplicateTitles.push({ title, targets });
    }
  }
  const totalScore = entities.reduce((acc, e) => acc + e.score, 0);
  const avgScore = entities.length > 0 ? Math.round(totalScore / entities.length) : 0;
  const top6ReadyCount = entities.filter((e) => e.score >= 85).length;
  const needsTuningCount = entities.filter((e) => e.score >= 60 && e.score < 85).length;
  const weakCount = entities.filter((e) => e.score < 60).length;
  return {
    entities,
    duplicateTitles,
    missingDescriptions,
    missingImageAlt,
    invalidSlugs,
    totalIndexedPages: entities.filter((e) => e.isPublished).length,
    summary: {
      avgScore,
      top6ReadyCount,
      needsTuningCount,
      weakCount
    }
  };
}
function escapeXml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function buildSitemapXml(db, originOverride) {
  const baseUrl = (originOverride || db.seoConfig.siteUrl || "https://gpa-tools-ecommerce.vercel.app").replace(
    /\/+$/,
    ""
  );
  const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  const entryMap = /* @__PURE__ */ new Map();
  const addEntry = (pathUrl, entry) => {
    const cleanPath = pathUrl.startsWith("/") ? pathUrl : `/${pathUrl}`;
    const loc = cleanPath === "/" ? `${baseUrl}/` : `${baseUrl}${cleanPath}`;
    if (!entryMap.has(loc)) {
      entryMap.set(loc, {
        ...entry,
        loc,
        imageLoc: entry.imageLoc && !entry.imageLoc.startsWith("http") && !entry.imageLoc.startsWith("data:") ? `${baseUrl}${entry.imageLoc.startsWith("/") ? "" : "/"}${entry.imageLoc}` : entry.imageLoc && entry.imageLoc.startsWith("http") ? entry.imageLoc : void 0
      });
    }
  };
  addEntry("/", {
    lastmod: today,
    changefreq: "daily",
    priority: "1.0",
    imageLoc: db.seoConfig.defaultOgImage,
    imageTitle: db.seoConfig.siteName
  });
  addEntry("/mua-sam-theo-thuong-hieu", {
    lastmod: today,
    changefreq: "weekly",
    priority: "0.85"
  });
  for (const c of db.categories.filter((x) => x.isVisible)) {
    if (c.slug === "mua-sam-theo-thuong-hieu") continue;
    addEntry(`/${c.slug}`, {
      lastmod: (c.updatedAt || today).slice(0, 10),
      changefreq: "daily",
      priority: "0.9",
      imageLoc: c.imageUrl,
      imageTitle: c.name
    });
  }
  addEntry("/deal-hoi-hom-nay", { lastmod: today, changefreq: "daily", priority: "0.9" });
  addEntry("/combo-gia-tot", { lastmod: today, changefreq: "daily", priority: "0.85" });
  for (const fc of FEATURED_CATEGORIES_16_SLUGS) {
    addEntry(fc.path, {
      lastmod: today,
      changefreq: "daily",
      priority: "0.85",
      imageLoc: fc.imageUrl,
      imageTitle: fc.name
    });
  }
  for (const b of db.brands) {
    addEntry(`/mua-sam-theo-thuong-hieu/${b.slug}`, {
      lastmod: (b.updatedAt || today).slice(0, 10),
      changefreq: "weekly",
      priority: "0.85",
      imageLoc: b.logoUrl,
      imageTitle: b.name
    });
  }
  for (const p of db.products.filter((x) => x.isPublished)) {
    const subSlug = toSlug(p.subCategory || "san-pham");
    addEntry(`/${toSlug(p.categoryId)}/${subSlug}`, {
      lastmod: (p.updatedAt || today).slice(0, 10),
      changefreq: "weekly",
      priority: "0.8"
    });
    const canonicalProductPath = `/${toSlug(p.categoryId)}/${subSlug}/${toSlug(p.slug)}`;
    addEntry(canonicalProductPath, {
      lastmod: (p.updatedAt || today).slice(0, 10),
      changefreq: "daily",
      priority: "0.85",
      imageLoc: p.imageUrl,
      imageTitle: p.seo?.imageAlt || p.name
    });
  }
  for (const a of db.articles.filter((x) => x.isPublished)) {
    addEntry(`/bai-viet/${toSlug(a.slug)}`, {
      lastmod: (a.updatedAt || a.publishedAt || today).slice(0, 10),
      changefreq: "weekly",
      priority: "0.75",
      imageLoc: a.thumbnailUrl,
      imageTitle: a.title
    });
  }
  const urls = Array.from(entryMap.values());
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...urls.map((u) => {
      const imageXml = u.imageLoc ? `
    <image:image>
      <image:loc>${escapeXml(u.imageLoc)}</image:loc>${u.imageTitle ? `
      <image:title>${escapeXml(u.imageTitle)}</image:title>` : ""}
    </image:image>` : "";
      return `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${escapeXml(u.lastmod)}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>${imageXml}
  </url>`;
    }),
    "</urlset>"
  ];
  return { xml: lines.join("\n"), urlCount: urls.length };
}
var FEATURED_CATEGORIES_16_SLUGS = [
  { path: "/may-han-phu-kien/may-han", name: "M\xE1y h\xE0n" },
  { path: "/dung-cu-dung-pin/may-khoan-pin", name: "M\xE1y khoan pin", imageUrl: "/assets/images/product_cordless_drill_1796048679613.jpg" },
  { path: "/dung-cu-dung-pin/may-siet-bu-long-pin", name: "M\xE1y si\u1EBFt bulong" },
  { path: "/dung-cu-dung-dien/may-mai", name: "M\xE1y m\xE0i", imageUrl: "/assets/images/product_angle_grinder_1796048679713.jpg" },
  { path: "/dung-cu-khi-nen/may-nen-khi", name: "M\xE1y n\xE9n kh\xED" },
  { path: "/may-rua-ap-luc/may-rua-xe", name: "M\xE1y r\u1EEDa xe", imageUrl: "/assets/images/product_pressure_washer_1796048680528.jpg" },
  { path: "/may-duc-be-tong", name: "M\xE1y \u0111\u1EE5c b\xEA t\xF4ng" },
  { path: "/may-laser", name: "M\xE1y laser", imageUrl: "/assets/images/product_laser_level_1796048680399.jpg" },
  { path: "/may-cat-sat", name: "M\xE1y c\u1EAFt s\u1EAFt" },
  { path: "/thang-nhom", name: "Thang nh\xF4m" },
  { path: "/do-nghe", name: "\u0110\u1ED3 ngh\u1EC1", imageUrl: "/assets/images/product_hand_tool_set_1796048681253.jpg" },
  { path: "/phu-kien-may-han", name: "Ph\u1EE5 ki\u1EC7n m\xE1y h\xE0n" },
  { path: "/dung-cu-lam-vuon", name: "D\u1EE5ng c\u1EE5 l\xE0m v\u01B0\u1EDDn" },
  { path: "/dung-cu-dung-pin/pin_va_sac", name: "Pin & S\u1EA1c" },
  { path: "/may-hut-bui", name: "M\xE1y h\xFAt b\u1EE5i" },
  { path: "/bao-ho-lao-dong", name: "B\u1EA3o h\u1ED9 lao \u0111\u1ED9ng" }
];
function createSeoGenAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}
function extractJsonObject(raw) {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  try {
    return JSON.parse(candidate);
  } catch {
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error("Kh\xF4ng th\u1EC3 ph\xE2n t\xEDch k\u1EBFt qu\u1EA3 JSON t\u1EEB c\xF4ng c\u1EE5 nghi\xEAn c\u1EE9u SEO.");
  }
}
async function analyzeSeoWithGoogleSearch(params) {
  const ai = createSeoGenAIClient();
  if (!ai) {
    const err = new Error(
      "Ch\u01B0a c\u1EA5u h\xECnh GEMINI_API_KEY tr\xEAn m\xE1y ch\u1EE7. Kh\xF4ng th\u1EC3 th\u1EF1c hi\u1EC7n nghi\xEAn c\u1EE9u t\u1EEB kh\xF3a v\xE0 ph\xE2n t\xEDch \u0111\u1ED1i th\u1EE7 t\u1EEB Google Search."
    );
    err.statusCode = 503;
    throw err;
  }
  const prompt = `
H\xE3y d\xF9ng Google Search \u0111\u1EC3 kh\u1EA3o s\xE1t k\u1EBFt qu\u1EA3 t\xECm ki\u1EBFm Google t\u1EA1i Vi\u1EC7t Nam cho t\u1EEB kh\xF3a m\u1EE5c ti\xEAu:
- T\u1EEB kh\xF3a ch\xEDnh: "${params.keyword}"
- Ng\xE1ch kinh doanh: "${params.niche}"
- Trang \u0111ang t\u1ED1i \u01B0u cho website GPA Tools (Gia Ph\xFAc \xC2n): ${params.targetName || "Trang ch\u1EE7 / Danh m\u1EE5c thi\u1EBFt b\u1ECB c\xF4ng nghi\u1EC7p & d\u1EE5ng c\u1EE5 c\u1EA7m tay"}
- SEO Title hi\u1EC7n t\u1EA1i: "${params.currentTitle || "Ch\u01B0a thi\u1EBFt l\u1EADp"}"
- Meta Description hi\u1EC7n t\u1EA1i: "${params.currentDescription || "Ch\u01B0a thi\u1EBFt l\u1EADp"}"
- Slug hi\u1EC7n t\u1EA1i: "${params.currentSlug || "/"}"

M\u1EE5c ti\xEAu: \u0110\u01B0a trang c\u1EE7a GPA Tools l\xEAn v\u1ECB tr\xED s\u1ED1 6 tr\u1EDF l\xEAn (Top 1\u20136 Google Vi\u1EC7t Nam) b\u1EB1ng c\xE1ch ph\xE2n t\xEDch c\xE1c \u0111\u1ED1i th\u1EE7 \u0111ang x\u1EBFp h\u1EA1ng h\xE0ng \u0111\u1EA7u trong k\u1EBFt qu\u1EA3 t\xECm ki\u1EBFm v\u1EEBa tra c\u1EE9u v\xE0 thi\u1EBFt k\u1EBF b\u1ED9 t\u1EEB kh\xF3a + c\u1EA5u tr\xFAc n\u1ED9i dung \u0111\xE1nh b\u1EA1i h\u1ECD.

Tr\u1EA3 v\u1EC1 DUY NH\u1EA4T m\u1ED9t \u0111\u1ED1i t\u01B0\u1EE3ng JSON h\u1EE3p l\u1EC7 (kh\xF4ng th\xEAm gi\u1EA3i th\xEDch ngo\xE0i JSON) theo c\u1EA5u tr\xFAc sau:
{
  "primaryKeywords": [
    {
      "keyword": "t\u1EEB kh\xF3a SEO ch\xEDnh x\xE1c b\u1EB1ng ti\u1EBFng Vi\u1EC7t",
      "intent": "transactional | commercial | informational",
      "priority": "high | medium",
      "difficulty": "D\u1EC5 l\xEAn Top 6 | Trung b\xECnh | C\u1EA1nh tranh cao",
      "searchAngle": "l\xFD do ng\u01B0\u1EDDi mua t\xECm ki\u1EBFm & c\xE1ch ch\xE8n v\xE0o trang",
      "suggestedTitle": "ti\xEAu \u0111\u1EC1 g\u1EE3i \xFD 45-60 k\xFD t\u1EF1 ch\u1EE9a t\u1EEB kh\xF3a"
    }
  ],
  "longTailKeywords": ["t\u1EEB kh\xF3a \u0111u\xF4i d\xE0i 1", "t\u1EEB kh\xF3a \u0111u\xF4i d\xE0i 2", "... 6-8 t\u1EEB kh\xF3a"],
  "competitors": [
    {
      "name": "T\xEAn th\u01B0\u01A1ng hi\u1EC7u ho\u1EB7c trang \u0111\u1ED1i th\u1EE7 th\u1EF1c t\u1EBF tr\xEAn Google Search",
      "domain": "domain.vn",
      "url": "https://...",
      "estimatedRank": 1,
      "strengths": ["\u0111i\u1EC3m m\u1EA1nh SEO 1", "\u0111i\u1EC3m m\u1EA1nh 2"],
      "contentGapToBeat": "khe h\u1EDF c\u1EE5 th\u1EC3 GPA Tools c\u1EA7n l\xE0m t\u1ED1t h\u01A1n \u0111\u1EC3 v\u01B0\u1EE3t l\xEAn Top 6"
    }
  ],
  "recommendedTitle": "SEO Title t\u1ED1i \u01B0u 45-60 k\xFD t\u1EF1 ch\u1EE9a t\u1EEB kh\xF3a ch\xEDnh ngay \u0111\u1EA7u",
  "recommendedMetaDescription": "Meta Description 125-158 k\xFD t\u1EF1 c\xF3 l\u1EE3i \xEDch r\xF5 r\xE0ng & l\u1EDDi k\xEAu g\u1ECDi h\xE0nh \u0111\u1ED9ng",
  "recommendedH1": "Th\u1EBB H1 chu\u1EA9n SEO cho trang",
  "recommendedSlug": "slug-khong-dau-chuan-seo",
  "actionChecklistForTop6": [
    "B\u01B0\u1EDBc h\xE0nh \u0111\u1ED9ng c\u1EE5 th\u1EC3 1 \u0111\u1EC3 l\u1ECDt Top 1-6",
    "B\u01B0\u1EDBc 2...",
    "B\u01B0\u1EDBc 3...",
    "B\u01B0\u1EDBc 4...",
    "B\u01B0\u1EDBc 5..."
  ]
}
Y\xEAu c\u1EA7u:
- primaryKeywords: 5 \u0111\u1EBFn 6 t\u1EEB kh\xF3a c\xF3 kh\u1EA3 n\u0103ng chuy\u1EC3n \u0111\u1ED5i \u0111\u01A1n h\xE0ng cao v\xE0 d\u1EC5 v\xE0o Top 6.
- competitors: 4 \u0111\u1EBFn 6 \u0111\u1ED1i th\u1EE7 c\xF9ng ng\xE1ch th\u1EF1c s\u1EF1 xu\u1EA5t hi\u1EC7n trong Google Search (\u01B0u ti\xEAn website b\xE1n d\u1EE5ng c\u1EE5 \u0111i\u1EC7n/m\xE1y m\xF3c/c\xF4ng c\u1EE5 t\u1EA1i Vi\u1EC7t Nam).
- M\u1ECDi n\u1ED9i dung vi\u1EBFt b\u1EB1ng ti\u1EBFng Vi\u1EC7t chu\u1EA9n, th\u1EF1c t\u1EBF, kh\xF4ng b\u1ECBa s\u1ED1 li\u1EC7u traffic gi\u1EA3.
`;
  const response = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: prompt,
    config: {
      systemInstruction: "B\u1EA1n l\xE0 Chuy\xEAn gia SEO Th\u01B0\u01A1ng m\u1EA1i \u0110i\u1EC7n t\u1EED t\u1EA1i Vi\u1EC7t Nam chuy\xEAn ng\xE0nh d\u1EE5ng c\u1EE5 c\u1EA7m tay, m\xE1y m\xF3c k\u1EF9 thu\u1EADt v\xE0 thi\u1EBFt b\u1ECB c\xF4ng nghi\u1EC7p. Lu\xF4n s\u1EED d\u1EE5ng d\u1EEF li\u1EC7u t\u1EEB Google Search grounding \u0111\u1EC3 x\xE1c \u0111\u1ECBnh \u0111\u1ED1i th\u1EE7 th\u1EF1c t\u1EBF c\xF9ng ng\xE1ch v\xE0 tr\u1EA3 v\u1EC1 JSON thu\u1EA7n h\u1EE3p l\u1EC7.",
      tools: [{ googleSearch: {} }],
      thinkingConfig: {
        thinkingLevel: ThinkingLevel.MEDIUM
      }
    }
  });
  const rawText = response.text ?? "";
  if (!rawText.trim()) {
    throw new Error("D\u1ECBch v\u1EE5 ph\xE2n t\xEDch SEO kh\xF4ng tr\u1EA3 v\u1EC1 n\u1ED9i dung.");
  }
  const parsed = extractJsonObject(rawText);
  const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
  const groundingSources = [];
  const seenUris = /* @__PURE__ */ new Set();
  for (const chunk of chunks) {
    const uri = chunk?.web?.uri;
    const title = chunk?.web?.title || uri || "Ngu\u1ED3n Google Search";
    if (uri && !seenUris.has(uri)) {
      seenUris.add(uri);
      groundingSources.push({ title, uri });
    }
  }
  const rawPrimary = Array.isArray(parsed.primaryKeywords) ? parsed.primaryKeywords : [];
  const primaryKeywords = rawPrimary.map((item) => {
    const row = item || {};
    const intentRaw = String(row.intent || "commercial");
    const intent = intentRaw === "transactional" || intentRaw === "informational" ? intentRaw : "commercial";
    const priority = row.priority === "medium" ? "medium" : "high";
    return {
      keyword: String(row.keyword || "").trim(),
      intent,
      priority,
      difficulty: String(row.difficulty || "Trung b\xECnh").trim(),
      searchAngle: String(row.searchAngle || "").trim(),
      suggestedTitle: String(row.suggestedTitle || "").trim()
    };
  }).filter((k) => k.keyword.length > 0);
  const rawCompetitors = Array.isArray(parsed.competitors) ? parsed.competitors : [];
  const competitors = rawCompetitors.map((item, idx) => {
    const row = item || {};
    return {
      name: String(row.name || `\u0110\u1ED1i th\u1EE7 #${idx + 1}`).trim(),
      domain: String(row.domain || "").trim(),
      url: typeof row.url === "string" && row.url.startsWith("http") ? row.url : void 0,
      estimatedRank: typeof row.estimatedRank === "number" && row.estimatedRank >= 1 ? Math.min(10, Math.round(row.estimatedRank)) : idx + 1,
      strengths: Array.isArray(row.strengths) ? row.strengths.map((s) => String(s).trim()).filter(Boolean) : [],
      contentGapToBeat: String(row.contentGapToBeat || "").trim()
    };
  }).filter((c) => c.name.length > 0 || c.domain.length > 0);
  const longTailKeywords = Array.isArray(parsed.longTailKeywords) ? parsed.longTailKeywords.map((s) => String(s).trim()).filter(Boolean) : [];
  const actionChecklistForTop6 = Array.isArray(parsed.actionChecklistForTop6) ? parsed.actionChecklistForTop6.map((s) => String(s).trim()).filter(Boolean) : [];
  return {
    id: `seop-${Date.now()}`,
    targetKeyword: params.keyword,
    niche: params.niche,
    targetType: params.targetType,
    targetId: params.targetId,
    targetName: params.targetName,
    analyzedAt: (/* @__PURE__ */ new Date()).toISOString(),
    analyzedBy: params.analyzedBy,
    primaryKeywords,
    longTailKeywords,
    competitors,
    recommendedTitle: String(parsed.recommendedTitle || `${params.keyword} Ch\xEDnh H\xE3ng | GPA Tools`).trim(),
    recommendedMetaDescription: String(parsed.recommendedMetaDescription || "").trim(),
    recommendedH1: String(parsed.recommendedH1 || params.keyword).trim(),
    recommendedSlug: toSlug(String(parsed.recommendedSlug || params.keyword)),
    actionChecklistForTop6,
    groundingSources
  };
}

// admin_page/server/adminRouter.ts
var MEDIA_MIME_EXT = {
  "image/png": { ext: "png", mime: "image/png" },
  "image/jpeg": { ext: "jpg", mime: "image/jpeg" },
  "image/webp": { ext: "webp", mime: "image/webp" },
  "image/gif": { ext: "gif", mime: "image/gif" }
};
var MAX_UPLOAD_BYTES = 3 * 1024 * 1024;
function matchesImageMagicBytes(buf, mimeType) {
  if (buf.length < 12) return false;
  if (mimeType === "image/png") {
    return buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71;
  }
  if (mimeType === "image/jpeg") {
    return buf[0] === 255 && buf[1] === 216 && buf[2] === 255;
  }
  if (mimeType === "image/gif") {
    return buf.subarray(0, 4).toString("ascii") === "GIF8";
  }
  if (mimeType === "image/webp") {
    return buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
  }
  return false;
}
function containsUnsafeScript(value) {
  if (!value) return false;
  return /<\s*script|on\w+\s*=|javascript\s*:/i.test(value);
}
function getTimeRangeBounds(range, customFrom, customTo) {
  const now = /* @__PURE__ */ new Date();
  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  switch (range) {
    case "today":
      return { startMs: startOfToday.getTime(), endMs: endOfToday.getTime() };
    case "yesterday": {
      const s = new Date(startOfToday.getTime() - 864e5);
      const e = new Date(startOfToday.getTime() - 1);
      return { startMs: s.getTime(), endMs: e.getTime() };
    }
    case "7d":
      return { startMs: startOfToday.getTime() - 6 * 864e5, endMs: endOfToday.getTime() };
    case "30d":
      return { startMs: startOfToday.getTime() - 29 * 864e5, endMs: endOfToday.getTime() };
    case "this_month": {
      const s = new Date(now.getFullYear(), now.getMonth(), 1);
      return { startMs: s.getTime(), endMs: endOfToday.getTime() };
    }
    case "last_month": {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const e = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
      return { startMs: s.getTime(), endMs: e.getTime() };
    }
    case "quarter": {
      const qMonth = Math.floor(now.getMonth() / 3) * 3;
      const s = new Date(now.getFullYear(), qMonth, 1);
      return { startMs: s.getTime(), endMs: endOfToday.getTime() };
    }
    case "year": {
      const s = new Date(now.getFullYear(), 0, 1);
      return { startMs: s.getTime(), endMs: endOfToday.getTime() };
    }
    case "custom": {
      const s = customFrom ? new Date(customFrom).getTime() : 0;
      const e = customTo ? (/* @__PURE__ */ new Date(`${customTo}T23:59:59.999Z`)).getTime() : endOfToday.getTime();
      return {
        startMs: Number.isNaN(s) ? 0 : s,
        endMs: Number.isNaN(e) ? endOfToday.getTime() : e
      };
    }
    default:
      return { startMs: startOfToday.getTime() - 29 * 864e5, endMs: endOfToday.getTime() };
  }
}
function computeFinanceAndDashboard(db, range, from, to) {
  const { startMs, endMs } = getTimeRangeBounds(range, from, to);
  const ordersInRange = db.orders.filter((o) => {
    const t = new Date(o.createdAt).getTime();
    return t >= startMs && t <= endMs;
  });
  const nonCancelled = ordersInRange.filter((o) => o.orderStatus !== "cancelled");
  const orderedRevenue = nonCancelled.reduce((s, o) => s + o.total, 0);
  const paidRevenue = nonCancelled.filter((o) => o.paymentStatus === "paid").reduce((s, o) => s + o.total, 0);
  const unpaidRevenue = nonCancelled.filter((o) => o.paymentStatus === "unpaid" || o.paymentStatus === "pending_reconcile").reduce((s, o) => s + o.total, 0);
  const refundTotal = ordersInRange.filter((o) => o.orderStatus === "refunded" || o.paymentStatus === "refunded").reduce((s, o) => s + (o.refundAmount ?? o.total), 0);
  const discountTotal = nonCancelled.reduce((s, o) => s + o.discountAmount, 0);
  const shippingCollected = nonCancelled.reduce((s, o) => s + o.shippingFee, 0);
  const netRevenue = Math.max(0, orderedRevenue - refundTotal);
  let cogsTotal = 0;
  let missingCostItemCount = 0;
  let totalOrderItemCount = 0;
  for (const ord of nonCancelled) {
    if (ord.orderStatus === "refunded") continue;
    for (const item of ord.items) {
      totalOrderItemCount += 1;
      if (item.unitCost === null || item.unitCost === void 0) {
        missingCostItemCount += 1;
      } else {
        cogsTotal += item.unitCost * item.quantity;
      }
    }
  }
  const shippingBorneByStore = nonCancelled.reduce(
    (s, o) => s + (o.shippingCostByStore ?? 0),
    0
  );
  const expensesInRange = db.expenses.filter((e) => {
    const t = new Date(e.date).getTime();
    return t >= startMs && t <= endMs;
  });
  const adsExpense = expensesInRange.filter((e) => e.category === "ads").reduce((s, e) => s + e.amount, 0);
  const operatingExpense = expensesInRange.filter((e) => e.category === "operating").reduce((s, e) => s + e.amount, 0);
  const otherExpense = expensesInRange.filter((e) => e.category === "other" || e.category === "shipping_support").reduce((s, e) => s + e.amount, 0);
  const hasCompleteCostData = missingCostItemCount === 0 && totalOrderItemCount > 0;
  const grossProfit = hasCompleteCostData ? netRevenue - shippingCollected - cogsTotal : null;
  const estimatedNetProfit = grossProfit !== null ? grossProfit - shippingBorneByStore - adsExpense - operatingExpense - otherExpense : null;
  const profitMarginPercent = estimatedNetProfit !== null && netRevenue > 0 ? Number((estimatedNetProfit / netRevenue * 100).toFixed(1)) : null;
  const hasDemoOrders = ordersInRange.some((o) => o.isDemoData);
  return {
    range,
    hasDemoData: hasDemoOrders || expensesInRange.some((e) => e.isDemoData),
    hasCompleteCostData,
    missingCostItemCount,
    ordersCount: ordersInRange.length,
    pendingOrdersCount: ordersInRange.filter(
      (o) => ["new", "pending_confirm", "confirmed", "preparing", "shipping"].includes(o.orderStatus)
    ).length,
    completedOrdersCount: ordersInRange.filter((o) => o.orderStatus === "completed").length,
    cancelledOrdersCount: ordersInRange.filter((o) => o.orderStatus === "cancelled").length,
    orderedRevenue,
    paidRevenue,
    unpaidRevenue,
    refundTotal,
    netRevenue,
    discountTotal,
    shippingCollected,
    cogsTotal: missingCostItemCount === 0 ? cogsTotal : null,
    partialCogsRecorded: cogsTotal,
    shippingBorneByStore,
    adsExpense,
    operatingExpense,
    otherExpense,
    grossProfit,
    estimatedNetProfit,
    profitMarginPercent,
    ordersInRange,
    expensesInRange
  };
}
function createAdminRouter() {
  const router = Router();
  router.post(
    "/media/upload",
    requireAdminAuth,
    async (req, res) => {
      const actor = req.adminUser;
      const canUpload = hasPermission(actor.effectivePermissions, "products", "create") || hasPermission(actor.effectivePermissions, "products", "edit") || hasPermission(actor.effectivePermissions, "categories", "edit") || hasPermission(actor.effectivePermissions, "brands", "edit") || hasPermission(actor.effectivePermissions, "promotions", "create") || hasPermission(actor.effectivePermissions, "promotions", "edit") || hasPermission(actor.effectivePermissions, "content", "create") || hasPermission(actor.effectivePermissions, "content", "edit") || hasPermission(actor.effectivePermissions, "banners", "create") || hasPermission(actor.effectivePermissions, "banners", "edit") || hasPermission(actor.effectivePermissions, "articles", "create") || hasPermission(actor.effectivePermissions, "articles", "edit") || hasPermission(actor.effectivePermissions, "video_reviews", "create") || hasPermission(actor.effectivePermissions, "video_reviews", "edit") || hasPermission(actor.effectivePermissions, "settings", "edit");
      if (!canUpload) {
        res.status(403).json({ error: "B\u1EA1n kh\xF4ng c\xF3 quy\u1EC1n t\u1EA3i \u1EA3nh l\xEAn h\u1EC7 th\u1ED1ng." });
        return;
      }
      const { mimeType, dataBase64, filename } = req.body || {};
      const spec = mimeType ? MEDIA_MIME_EXT[mimeType] : void 0;
      if (!spec || typeof dataBase64 !== "string" || !dataBase64.trim()) {
        res.status(400).json({
          error: "Ch\u1EC9 h\u1ED7 tr\u1EE3 t\u1EA3i \u1EA3nh PNG, JPG, WEBP ho\u1EB7c GIF."
        });
        return;
      }
      const cleanBase64 = dataBase64.replace(/^data:[^;]+;base64,/, "").trim();
      const buffer = Buffer.from(cleanBase64, "base64");
      if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
        res.status(400).json({ error: "Dung l\u01B0\u1EE3ng \u1EA3nh kh\xF4ng h\u1EE3p l\u1EC7 (t\u1ED1i \u0111a 3MB)." });
        return;
      }
      if (!matchesImageMagicBytes(buffer, spec.mime)) {
        res.status(400).json({ error: "N\u1ED9i dung t\u1EC7p \u1EA3nh kh\xF4ng kh\u1EDBp \u0111\u1ECBnh d\u1EA1ng khai b\xE1o." });
        return;
      }
      try {
        await fs2.mkdir(UPLOADS_DIR, { recursive: true });
        const storedName = `img-${Date.now()}-${crypto2.randomUUID().slice(0, 8)}.${spec.ext}`;
        await fs2.writeFile(path2.join(UPLOADS_DIR, storedName), buffer);
        await mutateDb((db) => {
          appendActivityLog(db, {
            actorId: actor.id,
            actorName: actor.name,
            actorRole: actor.roleId,
            action: "UPLOAD_MEDIA",
            module: "content",
            targetLabel: storedName,
            detail: `T\u1EA3i \u1EA3nh l\xEAn t\u1EEB m\xE1y (${filename || storedName}, ${Math.round(buffer.length / 1024)} KB).`
          });
        });
        res.status(201).json({ url: `/api/admin/media/${storedName}` });
      } catch {
        res.status(500).json({ error: "Kh\xF4ng th\u1EC3 l\u01B0u t\u1EC7p \u1EA3nh l\xEAn m\xE1y ch\u1EE7." });
      }
    }
  );
  router.get("/media/:filename", async (req, res) => {
    const filename = String(req.params.filename || "");
    if (!/^img-\d+-[a-f0-9]+\.(png|jpg|webp|gif)$/.test(filename)) {
      res.status(404).end();
      return;
    }
    const ext = path2.extname(filename).slice(1);
    const mimeMap = {
      png: "image/png",
      jpg: "image/jpeg",
      webp: "image/webp",
      gif: "image/gif"
    };
    const filePath = path2.join(UPLOADS_DIR, filename);
    try {
      const content = await fs2.readFile(filePath);
      res.setHeader("Content-Type", mimeMap[ext] || "application/octet-stream");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
      res.send(content);
    } catch {
      res.status(404).end();
    }
  });
  router.get("/auth/status", async (_req, res) => {
    const db = await getDb();
    const envPasscodeConfigured = Boolean(getEnvBootstrapPasscode());
    const needsSetup = !envPasscodeConfigured && !db.superAdminClaimed;
    res.json({ needsSetup, envPasscodeConfigured });
  });
  router.post("/auth/setup", async (req, res) => {
    const envPasscode = getEnvBootstrapPasscode();
    if (envPasscode) {
      res.status(409).json({
        error: "M\u1EADt kh\u1EA9u qu\u1EA3n tr\u1ECB \u0111\xE3 \u0111\u01B0\u1EE3c c\u1EA5u h\xECnh qua bi\u1EBFn m\xF4i tr\u01B0\u1EDDng m\xE1y ch\u1EE7."
      });
      return;
    }
    const { name, email, phone, password } = req.body || {};
    if (!name || name.trim().length < 2) {
      res.status(400).json({ error: "Vui l\xF2ng nh\u1EADp h\u1ECD t\xEAn qu\u1EA3n tr\u1ECB vi\xEAn (t\u1ED1i thi\u1EC3u 2 k\xFD t\u1EF1)." });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: "Vui l\xF2ng nh\u1EADp email h\u1EE3p l\u1EC7." });
      return;
    }
    const cleanPassword = typeof password === "string" ? password.trim() : "";
    if (cleanPassword.length > 0 && cleanPassword.length < 8) {
      res.status(400).json({ error: "N\u1EBFu \u0111\u1EB7t m\u1EADt kh\u1EA9u, c\u1EA7n t\u1ED1i thi\u1EC3u 8 k\xFD t\u1EF1 (ho\u1EB7c \u0111\u1EC3 tr\u1ED1ng)." });
      return;
    }
    try {
      const created = await mutateDb((db) => {
        if (db.superAdminClaimed) {
          throw new Error("ALREADY_CLAIMED");
        }
        const now = (/* @__PURE__ */ new Date()).toISOString();
        const empId = `emp-super-${Date.now()}`;
        const newAdmin = {
          id: empId,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: (phone ?? "").trim() || "1800-6868",
          roleId: "super_admin",
          isActive: true,
          lastLoginAt: now,
          createdAt: now,
          passwordHash: cleanPassword ? hashPassword(cleanPassword) : null
        };
        db.employees.unshift(newAdmin);
        db.superAdminClaimed = true;
        appendActivityLog(db, {
          actorId: newAdmin.id,
          actorName: newAdmin.name,
          actorRole: "super_admin",
          action: "CLAIM_SUPER_ADMIN",
          module: "auth",
          detail: "Kh\u1EDFi t\u1EA1o t\xE0i kho\u1EA3n Super Admin \u0111\u1EA7u ti\xEAn cho h\u1EC7 th\u1ED1ng.",
          severity: "warning"
        });
        return newAdmin;
      });
      const token = signAdminToken({ sub: created.id, roleId: "super_admin" });
      res.status(201).json({
        token,
        user: {
          ...sanitizeEmployee(created),
          effectivePermissions: resolveEffectivePermissions("super_admin")
        }
      });
    } catch (err) {
      if (err instanceof Error && err.message === "ALREADY_CLAIMED") {
        res.status(409).json({
          error: "T\xE0i kho\u1EA3n Super Admin \u0111\xE3 \u0111\u01B0\u1EE3c thi\u1EBFt l\u1EADp tr\u01B0\u1EDBc \u0111\xF3. Vui l\xF2ng \u0111\u0103ng nh\u1EADp."
        });
        return;
      }
      res.status(500).json({ error: "Kh\xF4ng th\u1EC3 kh\u1EDFi t\u1EA1o t\xE0i kho\u1EA3n qu\u1EA3n tr\u1ECB." });
    }
  });
  router.post("/auth/login", async (req, res) => {
    const { identifier, password } = req.body || {};
    const envPasscode = getEnvBootstrapPasscode();
    const cleanId = (identifier ?? "").trim().toLowerCase();
    const cleanPassword = typeof password === "string" ? password : "";
    if (cleanPassword && envPasscode && (!cleanId || cleanId === "admin" || cleanId === "admin@gpatools.vn") && timingSafeStringMatch(cleanPassword, envPasscode)) {
      const token2 = signAdminToken({
        sub: "env-super-admin",
        roleId: "super_admin",
        isEnvSuperAdmin: true
      });
      await mutateDb((db2) => {
        appendActivityLog(db2, {
          actorId: "env-super-admin",
          actorName: "Qu\u1EA3n tr\u1ECB vi\xEAn c\u1EA5p cao (Env)",
          actorRole: "super_admin",
          action: "LOGIN",
          module: "auth",
          detail: "\u0110\u0103ng nh\u1EADp b\u1EB1ng m\xE3 qu\u1EA3n tr\u1ECB m\xF4i tr\u01B0\u1EDDng.",
          severity: "info"
        });
      });
      res.json({
        token: token2,
        user: {
          id: "env-super-admin",
          name: "Qu\u1EA3n tr\u1ECB vi\xEAn c\u1EA5p cao (Env)",
          email: "admin@gpatools.local",
          phone: "1800-6868",
          roleId: "super_admin",
          effectivePermissions: resolveEffectivePermissions("super_admin")
        }
      });
      return;
    }
    const db = await getDb();
    const isDefaultAdminShortcut = !cleanId || cleanId === "admin" || cleanId === "admin@gpatools.vn" || cleanId === "admin@gpatools.local";
    const matched = cleanId ? db.employees.find(
      (emp) => emp.email.toLowerCase() === cleanId || emp.phone.replace(/\s+/g, "") === cleanId
    ) : db.employees.find((emp) => emp.isActive && emp.roleId === "super_admin") ?? db.employees.find((emp) => emp.isActive);
    if (!matched && !cleanPassword.trim() && isDefaultAdminShortcut) {
      const token2 = signAdminToken({
        sub: "env-super-admin",
        roleId: "super_admin",
        isEnvSuperAdmin: true
      });
      await mutateDb((draft) => {
        appendActivityLog(draft, {
          actorId: "env-super-admin",
          actorName: "Qu\u1EA3n tr\u1ECB vi\xEAn GPA Admin",
          actorRole: "super_admin",
          action: "LOGIN",
          module: "auth",
          detail: "\u0110\u0103ng nh\u1EADp nhanh trang Admin kh\xF4ng c\u1EA7n m\u1EADt kh\u1EA9u.",
          severity: "info"
        });
      });
      res.json({
        token: token2,
        user: {
          id: "env-super-admin",
          name: "Qu\u1EA3n tr\u1ECB vi\xEAn GPA Admin",
          email: "admin@gpatools.vn",
          phone: "1800-6868",
          roleId: "super_admin",
          effectivePermissions: resolveEffectivePermissions("super_admin")
        }
      });
      return;
    }
    if (!matched) {
      res.status(401).json({ error: "Kh\xF4ng t\xECm th\u1EA5y t\xE0i kho\u1EA3n qu\u1EA3n tr\u1ECB ph\xF9 h\u1EE3p." });
      return;
    }
    if (!matched.isActive) {
      res.status(403).json({ error: "T\xE0i kho\u1EA3n nh\xE2n vi\xEAn hi\u1EC7n \u0111ang t\u1EA1m kh\xF3a." });
      return;
    }
    if (cleanPassword.trim() !== "") {
      if (!matched.passwordHash || !verifyPassword(cleanPassword, matched.passwordHash)) {
        res.status(401).json({ error: "M\u1EADt kh\u1EA9u kh\xF4ng ch\xEDnh x\xE1c (ho\u1EB7c \u0111\u1EC3 tr\u1ED1ng \u0111\u1EC3 \u0111\u0103ng nh\u1EADp tr\u1EF1c ti\u1EBFp)." });
        return;
      }
    }
    await mutateDb((draft) => {
      const target = draft.employees.find((e) => e.id === matched.id);
      if (target) {
        target.lastLoginAt = (/* @__PURE__ */ new Date()).toISOString();
      }
      appendActivityLog(draft, {
        actorId: matched.id,
        actorName: matched.name,
        actorRole: matched.roleId,
        action: "LOGIN",
        module: "auth",
        detail: cleanPassword.trim() ? `\u0110\u0103ng nh\u1EADp th\xE0nh c\xF4ng (${matched.roleId}).` : `\u0110\u0103ng nh\u1EADp kh\xF4ng m\u1EADt kh\u1EA9u th\xE0nh c\xF4ng (${matched.roleId}).`,
        severity: "info"
      });
    });
    const token = signAdminToken({ sub: matched.id, roleId: matched.roleId });
    res.json({
      token,
      user: {
        ...sanitizeEmployee(matched),
        effectivePermissions: resolveEffectivePermissions(matched.roleId, matched.customPermissions)
      }
    });
  });
  router.get("/auth/me", requireAdminAuth, (req, res) => {
    res.json({ user: req.adminUser });
  });
  router.post("/auth/logout", requireAdminAuth, async (req, res) => {
    const actor = req.adminUser;
    await mutateDb((db) => {
      appendActivityLog(db, {
        actorId: actor.id,
        actorName: actor.name,
        actorRole: actor.roleId,
        action: "LOGOUT",
        module: "auth",
        detail: "\u0110\u0103ng xu\u1EA5t kh\u1ECFi h\u1EC7 th\u1ED1ng Admin."
      });
    });
    res.json({ ok: true });
  });
  router.get(
    "/dashboard",
    requireAdminAuth,
    requirePermission("dashboard", "view"),
    async (req, res) => {
      const db = await getDb();
      const range = typeof req.query.range === "string" ? req.query.range : "30d";
      const from = typeof req.query.from === "string" ? req.query.from : void 0;
      const to = typeof req.query.to === "string" ? req.query.to : void 0;
      const summary = computeFinanceAndDashboard(db, range, from, to);
      const todaySummary = computeFinanceAndDashboard(db, "today");
      const activeProducts = db.products.filter((p) => p.isPublished);
      const lowStockProducts = db.products.filter(
        (p) => p.stockQuantity > 0 && p.stockQuantity <= p.minStockThreshold
      );
      const outOfStockProducts = db.products.filter((p) => p.stockQuantity <= 0);
      const newCustomersInRange = db.customers.filter((c) => {
        const { startMs, endMs } = getTimeRangeBounds(range, from, to);
        const t = new Date(c.createdAt).getTime();
        return t >= startMs && t <= endMs;
      }).length;
      const topProducts = [...db.products].sort((a, b) => b.salesCount - a.salesCount).slice(0, 6).map((p) => ({
        id: p.id,
        sku: p.sku,
        name: p.name,
        brand: p.brand,
        imageUrl: p.imageUrl,
        price: p.price,
        salesCount: p.salesCount,
        stockQuantity: p.stockQuantity,
        estimatedRevenue: p.price * p.salesCount
      }));
      const categoryMap = /* @__PURE__ */ new Map();
      for (const cat of db.categories.filter((c) => c.level === 1)) {
        categoryMap.set(cat.id, { id: cat.id, name: cat.name, revenue: 0, count: 0 });
      }
      for (const p of db.products) {
        const entry = categoryMap.get(p.categoryId);
        if (entry) {
          entry.revenue += p.price * p.salesCount;
          entry.count += p.salesCount;
        }
      }
      const topCategories = Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6);
      const brandMap = /* @__PURE__ */ new Map();
      for (const p of db.products) {
        brandMap.set(p.brand, (brandMap.get(p.brand) ?? 0) + p.price * p.salesCount);
      }
      const revenueByBrand = Array.from(brandMap.entries()).map(([brand, revenue]) => ({ brand, revenue })).sort((a, b) => b.revenue - a.revenue).slice(0, 8);
      const chartSeries = Array.from({ length: 7 }).map((_, idx) => {
        const dayOffset = 6 - idx;
        const d = new Date(Date.now() - dayOffset * 864e5);
        const dateKey = d.toISOString().slice(0, 10);
        const dayOrders = db.orders.filter(
          (o) => o.createdAt.slice(0, 10) === dateKey && o.orderStatus !== "cancelled"
        );
        return {
          label: `${d.getDate()}/${d.getMonth() + 1}`,
          dateKey,
          orderedRevenue: dayOrders.reduce((s, o) => s + o.total, 0),
          paidRevenue: dayOrders.filter((o) => o.paymentStatus === "paid").reduce((s, o) => s + o.total, 0),
          orderCount: dayOrders.length
        };
      });
      const avgOrderValue = summary.ordersCount > 0 ? Math.round(summary.orderedRevenue / summary.ordersCount) : 0;
      res.json({
        summary,
        todayRevenue: todaySummary.orderedRevenue,
        activeProductsCount: activeProducts.length,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length,
        totalCustomers: db.customers.length,
        newCustomersInRange,
        avgOrderValue,
        conversionRatePercent: db.analyticsConfig.ga4Connected ? 2.4 : null,
        topProducts,
        topCategories,
        revenueByBrand,
        chartSeries,
        lowStockAlerts: [...outOfStockProducts, ...lowStockProducts].slice(0, 8).map((p) => ({
          id: p.id,
          sku: p.sku,
          name: p.name,
          imageUrl: p.imageUrl,
          stockQuantity: p.stockQuantity,
          minStockThreshold: p.minStockThreshold
        }))
      });
    }
  );
  router.get(
    "/products",
    requireAdminAuth,
    requirePermission("products", "view"),
    async (_req, res) => {
      const db = await getDb();
      res.json({ items: db.products });
    }
  );
  router.post(
    "/products",
    requireAdminAuth,
    requirePermission("products", "create"),
    async (req, res) => {
      const body = req.body || {};
      if (!body.name?.trim() || !body.sku?.trim() || typeof body.price !== "number" || body.price < 0) {
        res.status(400).json({ error: "T\xEAn s\u1EA3n ph\u1EA9m, SKU v\xE0 gi\xE1 b\xE1n h\u1EE3p l\u1EC7 l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      if (!isSafeMediaOrLinkUrl(body.imageUrl) || !isSafeMediaOrLinkUrl(body.videoUrl) || Array.isArray(body.galleryImages) && body.galleryImages.some((u) => !isSafeMediaOrLinkUrl(u))) {
        res.status(400).json({ error: "\u0110\u01B0\u1EDDng d\u1EABn \u1EA3nh ho\u1EB7c video kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      try {
        const created = await mutateDb((db) => {
          const dup = db.products.find(
            (p) => p.sku.toLowerCase() === body.sku.trim().toLowerCase()
          );
          if (dup) throw new Error("DUPLICATE_SKU");
          const now = (/* @__PURE__ */ new Date()).toISOString();
          const slug = body.slug?.trim() || toSlug(body.name);
          const newProduct = {
            id: `prod-${Date.now()}`,
            slug,
            sku: body.sku.trim().toUpperCase(),
            barcode: body.barcode?.trim() || `89360${Date.now().toString().slice(-7)}`,
            name: body.name.trim(),
            brand: body.brand?.trim() || "GPA Tools",
            categoryId: body.categoryId || "dung-cu-dung-pin",
            subCategory: body.subCategory?.trim() || "Thi\u1EBFt b\u1ECB ti\xEAu chu\u1EA9n",
            powerSource: body.powerSource || "pin",
            costPrice: typeof body.costPrice === "number" ? body.costPrice : null,
            price: body.price,
            originalPrice: body.originalPrice,
            promoPrice: body.promoPrice,
            discountPercent: body.discountPercent,
            stockQuantity: typeof body.stockQuantity === "number" ? Math.max(0, body.stockQuantity) : 0,
            minStockThreshold: typeof body.minStockThreshold === "number" ? Math.max(0, body.minStockThreshold) : 5,
            isPublished: body.isPublished ?? true,
            imageUrl: body.imageUrl,
            galleryImages: Array.isArray(body.galleryImages) ? body.galleryImages : [],
            videoUrl: body.videoUrl,
            shortSummary: body.shortSummary?.trim() || body.name.trim(),
            description: body.description?.trim() || "",
            specs: Array.isArray(body.specs) ? body.specs : [],
            origin: body.origin?.trim() || "Ch\xEDnh h\xE3ng",
            warrantyMonths: typeof body.warrantyMonths === "number" ? body.warrantyMonths : 12,
            weightKg: typeof body.weightKg === "number" ? body.weightKg : 1.5,
            dimensionsCm: body.dimensionsCm?.trim() || "30 x 20 x 10 cm",
            relatedProductIds: Array.isArray(body.relatedProductIds) ? body.relatedProductIds : [],
            suggestedProductIds: Array.isArray(body.suggestedProductIds) ? body.suggestedProductIds : [],
            salesCount: 0,
            rating: 5,
            reviewCount: 0,
            variants: Array.isArray(body.variants) && body.variants.length > 0 ? body.variants : [
              {
                id: `var-${Date.now()}`,
                label: "Phi\xEAn b\u1EA3n ti\xEAu chu\u1EA9n",
                sku: body.sku.trim().toUpperCase(),
                costPrice: typeof body.costPrice === "number" ? body.costPrice : null,
                price: body.price,
                originalPrice: body.originalPrice,
                stockQuantity: typeof body.stockQuantity === "number" ? Math.max(0, body.stockQuantity) : 0,
                inStock: (body.stockQuantity ?? 0) > 0
              }
            ],
            seo: body.seo ?? {
              seoTitle: `${body.name.trim()} | GPA Tools`,
              metaDescription: body.shortSummary?.trim() || body.name.trim(),
              slug,
              canonicalUrl: `/${body.categoryId || "dung-cu-dung-pin"}/${slug}`,
              metaRobots: "index,follow",
              focusKeywords: [body.name.trim()],
              ogTitle: body.name.trim(),
              ogDescription: body.shortSummary?.trim() || body.name.trim(),
              ogImage: body.imageUrl ?? "",
              imageAlt: body.name.trim(),
              schemaType: "Product"
            },
            createdAt: now,
            updatedAt: now,
            isDemoData: false
          };
          db.products.unshift(newProduct);
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "CREATE_PRODUCT",
            module: "products",
            targetId: newProduct.id,
            targetLabel: newProduct.sku,
            detail: `T\u1EA1o s\u1EA3n ph\u1EA9m m\u1EDBi "${newProduct.name}" (${newProduct.sku}).`
          });
          return newProduct;
        });
        res.status(201).json({ item: created });
      } catch (err) {
        if (err instanceof Error && err.message === "DUPLICATE_SKU") {
          res.status(409).json({ error: "M\xE3 SKU \u0111\xE3 t\u1ED3n t\u1EA1i trong h\u1EC7 th\u1ED1ng." });
          return;
        }
        res.status(500).json({ error: "Kh\xF4ng th\u1EC3 t\u1EA1o s\u1EA3n ph\u1EA9m m\u1EDBi." });
      }
    }
  );
  router.put(
    "/products/:id",
    requireAdminAuth,
    requirePermission("products", "edit"),
    async (req, res) => {
      const { id } = req.params;
      const body = req.body || {};
      if (!isSafeMediaOrLinkUrl(body.imageUrl) || !isSafeMediaOrLinkUrl(body.videoUrl) || Array.isArray(body.galleryImages) && body.galleryImages.some((u) => !isSafeMediaOrLinkUrl(u))) {
        res.status(400).json({ error: "\u0110\u01B0\u1EDDng d\u1EABn \u1EA3nh ho\u1EB7c video kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const idx = db.products.findIndex((p) => p.id === id);
          if (idx === -1) throw new Error("NOT_FOUND");
          const prev = db.products[idx];
          const nextSku = (body.sku ?? prev.sku).trim().toUpperCase();
          const skuConflict = db.products.find(
            (p) => p.id !== id && p.sku.toLowerCase() === nextSku.toLowerCase()
          );
          if (skuConflict) throw new Error("DUPLICATE_SKU");
          const priceChanged = typeof body.price === "number" && body.price !== prev.price;
          const nextProduct = {
            ...prev,
            ...body,
            id: prev.id,
            sku: nextSku,
            updatedAt: (/* @__PURE__ */ new Date()).toISOString()
          };
          db.products[idx] = nextProduct;
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: priceChanged ? "UPDATE_PRODUCT_PRICE" : "UPDATE_PRODUCT",
            module: "products",
            targetId: nextProduct.id,
            targetLabel: nextProduct.sku,
            detail: priceChanged ? `C\u1EADp nh\u1EADt gi\xE1 "${nextProduct.name}" t\u1EEB ${prev.price}\u0111 th\xE0nh ${nextProduct.price}\u0111.` : `C\u1EADp nh\u1EADt th\xF4ng tin s\u1EA3n ph\u1EA9m "${nextProduct.name}".`,
            severity: priceChanged ? "warning" : "info"
          });
          return nextProduct;
        });
        res.json({ item: updated });
      } catch (err) {
        if (err instanceof Error && err.message === "NOT_FOUND") {
          res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y s\u1EA3n ph\u1EA9m." });
          return;
        }
        if (err instanceof Error && err.message === "DUPLICATE_SKU") {
          res.status(409).json({ error: "M\xE3 SKU tr\xF9ng v\u1EDBi s\u1EA3n ph\u1EA9m kh\xE1c." });
          return;
        }
        res.status(500).json({ error: "Kh\xF4ng th\u1EC3 c\u1EADp nh\u1EADt s\u1EA3n ph\u1EA9m." });
      }
    }
  );
  router.post(
    "/products/:id/duplicate",
    requireAdminAuth,
    requirePermission("products", "create"),
    async (req, res) => {
      try {
        const cloned = await mutateDb((db) => {
          const source = db.products.find((p) => p.id === req.params.id);
          if (!source) throw new Error("NOT_FOUND");
          const suffix = Date.now().toString().slice(-4);
          const now = (/* @__PURE__ */ new Date()).toISOString();
          const copy = {
            ...source,
            id: `prod-${Date.now()}`,
            sku: `${source.sku}-COPY-${suffix}`,
            slug: `${source.slug}-copy-${suffix}`,
            name: `${source.name} (B\u1EA3n sao)`,
            isPublished: false,
            salesCount: 0,
            variants: source.variants.map((v, i) => ({
              ...v,
              id: `var-${Date.now()}-${i}`,
              sku: `${v.sku}-COPY-${suffix}`
            })),
            createdAt: now,
            updatedAt: now
          };
          db.products.unshift(copy);
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "DUPLICATE_PRODUCT",
            module: "products",
            targetId: copy.id,
            targetLabel: copy.sku,
            detail: `Nh\xE2n b\u1EA3n s\u1EA3n ph\u1EA9m t\u1EEB ${source.sku} sang ${copy.sku}.`
          });
          return copy;
        });
        res.status(201).json({ item: cloned });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y s\u1EA3n ph\u1EA9m ngu\u1ED3n \u0111\u1EC3 nh\xE2n b\u1EA3n." });
      }
    }
  );
  router.post(
    "/products/bulk-status",
    requireAdminAuth,
    requirePermission("products", "edit"),
    async (req, res) => {
      const { ids, isPublished } = req.body || {};
      if (!Array.isArray(ids) || ids.length === 0 || typeof isPublished !== "boolean") {
        res.status(400).json({ error: "Danh s\xE1ch s\u1EA3n ph\u1EA9m v\xE0 tr\u1EA1ng th\xE1i hi\u1EC3n th\u1ECB kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      const count = await mutateDb((db) => {
        let updatedCount = 0;
        const now = (/* @__PURE__ */ new Date()).toISOString();
        for (const p of db.products) {
          if (ids.includes(p.id)) {
            p.isPublished = isPublished;
            p.updatedAt = now;
            updatedCount += 1;
          }
        }
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "BULK_TOGGLE_PRODUCTS",
          module: "products",
          detail: `${isPublished ? "Hi\u1EC3n th\u1ECB" : "\u1EA8n"} h\xE0ng lo\u1EA1t ${updatedCount} s\u1EA3n ph\u1EA9m.`
        });
        return updatedCount;
      });
      res.json({ updatedCount: count });
    }
  );
  router.delete(
    "/products/:id",
    requireAdminAuth,
    requirePermission("products", "delete"),
    async (req, res) => {
      try {
        await mutateDb((db) => {
          const idx = db.products.findIndex((p) => p.id === req.params.id);
          if (idx === -1) throw new Error("NOT_FOUND");
          const [removed] = db.products.splice(idx, 1);
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "DELETE_PRODUCT",
            module: "products",
            targetId: removed.id,
            targetLabel: removed.sku,
            detail: `X\xF3a s\u1EA3n ph\u1EA9m "${removed.name}" (${removed.sku}).`,
            severity: "warning"
          });
        });
        res.json({ ok: true });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y s\u1EA3n ph\u1EA9m \u0111\u1EC3 x\xF3a." });
      }
    }
  );
  router.post(
    "/products/import",
    requireAdminAuth,
    requirePermission("products", "create"),
    async (req, res) => {
      const { rows, updateExistingBySku, confirmedOverwrite } = req.body || {};
      if (!Array.isArray(rows) || rows.length === 0) {
        res.status(400).json({ error: "Kh\xF4ng c\xF3 d\xF2ng d\u1EEF li\u1EC7u h\u1EE3p l\u1EC7 \u0111\u1EC3 nh\u1EADp." });
        return;
      }
      if (updateExistingBySku && !confirmedOverwrite) {
        res.status(400).json({
          error: "Vui l\xF2ng x\xE1c nh\u1EADn cho ph\xE9p ghi \u0111\xE8 d\u1EEF li\u1EC7u theo SKU tr\u01B0\u1EDBc khi th\u1EF1c hi\u1EC7n."
        });
        return;
      }
      const report = await mutateDb((db) => {
        let createdCount = 0;
        let updatedCount = 0;
        const errors = [];
        const seenInFile = /* @__PURE__ */ new Set();
        const now = (/* @__PURE__ */ new Date()).toISOString();
        rows.forEach((row, index) => {
          const sku = (row.sku ?? "").trim().toUpperCase();
          const name = (row.name ?? "").trim();
          const price = Number(row.price);
          if (!sku || !name || Number.isNaN(price) || price < 0) {
            errors.push({
              rowIndex: index + 1,
              sku: sku || "(Tr\u1ED1ng)",
              reason: "Thi\u1EBFu SKU, t\xEAn s\u1EA3n ph\u1EA9m ho\u1EB7c gi\xE1 b\xE1n kh\xF4ng h\u1EE3p l\u1EC7"
            });
            return;
          }
          if (seenInFile.has(sku)) {
            errors.push({
              rowIndex: index + 1,
              sku,
              reason: "Tr\xF9ng m\xE3 SKU ngay trong t\u1EC7p t\u1EA3i l\xEAn"
            });
            return;
          }
          seenInFile.add(sku);
          const existing = db.products.find((p) => p.sku.toUpperCase() === sku);
          if (existing) {
            if (!updateExistingBySku) {
              errors.push({
                rowIndex: index + 1,
                sku,
                reason: "SKU \u0111\xE3 t\u1ED3n t\u1EA1i (ch\u01B0a b\u1EADt ch\u1EBF \u0111\u1ED9 c\u1EADp nh\u1EADt ghi \u0111\xE8)"
              });
              return;
            }
            if (!hasPermission(req.adminUser.effectivePermissions, "products", "edit")) {
              errors.push({
                rowIndex: index + 1,
                sku,
                reason: "T\xE0i kho\u1EA3n kh\xF4ng c\xF3 quy\u1EC1n ch\u1EC9nh s\u1EEDa s\u1EA3n ph\u1EA9m \u0111\xE3 t\u1ED3n t\u1EA1i"
              });
              return;
            }
            existing.name = name;
            if (row.brand?.trim()) existing.brand = row.brand.trim();
            if (row.categoryId?.trim()) existing.categoryId = row.categoryId.trim();
            if (row.subCategory?.trim()) existing.subCategory = row.subCategory.trim();
            existing.price = price;
            if (row.costPrice !== void 0 && row.costPrice !== null && !Number.isNaN(Number(row.costPrice))) {
              existing.costPrice = Number(row.costPrice);
            }
            if (row.stockQuantity !== void 0 && !Number.isNaN(Number(row.stockQuantity))) {
              existing.stockQuantity = Math.max(0, Number(row.stockQuantity));
            }
            existing.updatedAt = now;
            updatedCount += 1;
          } else {
            const slug = toSlug(name);
            const stockQty = row.stockQuantity !== void 0 && !Number.isNaN(Number(row.stockQuantity)) ? Math.max(0, Number(row.stockQuantity)) : 10;
            const cost = row.costPrice !== void 0 && row.costPrice !== null && !Number.isNaN(Number(row.costPrice)) ? Number(row.costPrice) : null;
            db.products.unshift({
              id: `prod-imp-${Date.now()}-${index}`,
              slug,
              sku,
              barcode: `89360${Date.now().toString().slice(-6)}${index}`,
              name,
              brand: row.brand?.trim() || "GPA Tools",
              categoryId: row.categoryId?.trim() || "dung-cu-cam-tay",
              subCategory: row.subCategory?.trim() || "Thi\u1EBFt b\u1ECB nh\u1EADp h\xE0ng lo\u1EA1t",
              powerSource: "thucong",
              costPrice: cost,
              price,
              stockQuantity: stockQty,
              minStockThreshold: 5,
              isPublished: true,
              galleryImages: [],
              shortSummary: name,
              description: name,
              specs: [],
              origin: "Ch\xEDnh h\xE3ng",
              warrantyMonths: 12,
              weightKg: 1.5,
              dimensionsCm: "30 x 20 x 10 cm",
              relatedProductIds: [],
              suggestedProductIds: [],
              salesCount: 0,
              rating: 5,
              reviewCount: 0,
              variants: [
                {
                  id: `var-imp-${Date.now()}-${index}`,
                  label: "Phi\xEAn b\u1EA3n ti\xEAu chu\u1EA9n",
                  sku,
                  costPrice: cost,
                  price,
                  stockQuantity: stockQty,
                  inStock: stockQty > 0
                }
              ],
              seo: {
                seoTitle: `${name} | GPA Tools`,
                metaDescription: name,
                slug,
                canonicalUrl: `/${row.categoryId?.trim() || "dung-cu-cam-tay"}/${slug}`,
                metaRobots: "index,follow",
                focusKeywords: [name],
                ogTitle: name,
                ogDescription: name,
                ogImage: "",
                imageAlt: name,
                schemaType: "Product"
              },
              createdAt: now,
              updatedAt: now
            });
            createdCount += 1;
          }
        });
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "IMPORT_PRODUCTS",
          module: "products",
          detail: `Import h\xE0ng lo\u1EA1t: t\u1EA1o m\u1EDBi ${createdCount}, c\u1EADp nh\u1EADt ${updatedCount}, l\u1ED7i ${errors.length}.`,
          severity: updatedCount > 0 ? "warning" : "info"
        });
        return { createdCount, updatedCount, failedCount: errors.length, errors };
      });
      res.json(report);
    }
  );
  router.get(
    "/categories",
    requireAdminAuth,
    requirePermission("categories", "view"),
    async (_req, res) => {
      const db = await getDb();
      res.json({ items: db.categories });
    }
  );
  router.post(
    "/categories",
    requireAdminAuth,
    requirePermission("categories", "create"),
    async (req, res) => {
      const body = req.body || {};
      if (!body.name?.trim()) {
        res.status(400).json({ error: "T\xEAn danh m\u1EE5c l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      const created = await mutateDb((db) => {
        const slug = body.slug?.trim() || toSlug(body.name);
        const parent = body.parentId ? db.categories.find((c) => c.id === body.parentId) : null;
        const item = {
          id: `cat-${Date.now()}`,
          name: body.name.trim(),
          slug,
          parentId: parent ? parent.id : null,
          level: parent ? parent.level + 1 : 1,
          sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : db.categories.length + 1,
          imageUrl: isSafeMediaOrLinkUrl(body.imageUrl) ? body.imageUrl : void 0,
          description: body.description?.trim() || "",
          attributeFilters: Array.isArray(body.attributeFilters) ? body.attributeFilters : [],
          isVisible: body.isVisible ?? true,
          seo: body.seo ?? {
            seoTitle: `${body.name.trim()} | GPA Tools`,
            metaDescription: body.description?.trim() || body.name.trim(),
            slug,
            canonicalUrl: `/${slug}`,
            metaRobots: "index,follow",
            focusKeywords: [body.name.trim()],
            ogTitle: body.name.trim(),
            ogDescription: body.description?.trim() || "",
            ogImage: "",
            imageAlt: body.name.trim(),
            schemaType: "CollectionPage"
          },
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        db.categories.push(item);
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "CREATE_CATEGORY",
          module: "categories",
          targetId: item.id,
          targetLabel: item.name,
          detail: `Th\xEAm danh m\u1EE5c "${item.name}" (c\u1EA5p ${item.level}).`
        });
        return item;
      });
      res.status(201).json({ item: created });
    }
  );
  router.put(
    "/categories/:id",
    requireAdminAuth,
    requirePermission("categories", "edit"),
    async (req, res) => {
      const body = req.body || {};
      if (!isSafeMediaOrLinkUrl(body.imageUrl)) {
        res.status(400).json({ error: "\u0110\u01B0\u1EDDng d\u1EABn \u1EA3nh danh m\u1EE5c kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const idx = db.categories.findIndex((c) => c.id === req.params.id);
          if (idx === -1) throw new Error("NOT_FOUND");
          const next = {
            ...db.categories[idx],
            ...body,
            id: db.categories[idx].id,
            updatedAt: (/* @__PURE__ */ new Date()).toISOString()
          };
          db.categories[idx] = next;
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "UPDATE_CATEGORY",
            module: "categories",
            targetId: next.id,
            targetLabel: next.name,
            detail: `C\u1EADp nh\u1EADt danh m\u1EE5c "${next.name}".`
          });
          return next;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y danh m\u1EE5c." });
      }
    }
  );
  router.delete(
    "/categories/:id",
    requireAdminAuth,
    requirePermission("categories", "delete"),
    async (req, res) => {
      try {
        await mutateDb((db) => {
          const idx = db.categories.findIndex((c) => c.id === req.params.id);
          if (idx === -1) throw new Error("NOT_FOUND");
          const [removed] = db.categories.splice(idx, 1);
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "DELETE_CATEGORY",
            module: "categories",
            targetId: removed.id,
            targetLabel: removed.name,
            detail: `X\xF3a danh m\u1EE5c "${removed.name}".`,
            severity: "warning"
          });
        });
        res.json({ ok: true });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y danh m\u1EE5c." });
      }
    }
  );
  router.get(
    "/brands",
    requireAdminAuth,
    requirePermission("brands", "view"),
    async (_req, res) => {
      const db = await getDb();
      res.json({ items: db.brands });
    }
  );
  router.post(
    "/brands",
    requireAdminAuth,
    requirePermission("brands", "create"),
    async (req, res) => {
      const body = req.body || {};
      if (!body.name?.trim()) {
        res.status(400).json({ error: "T\xEAn th\u01B0\u01A1ng hi\u1EC7u l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      const created = await mutateDb((db) => {
        const slug = body.slug?.trim() || toSlug(body.name);
        const item = {
          id: `brand-${Date.now()}`,
          name: body.name.trim(),
          slug,
          manufacturer: body.manufacturer?.trim() || body.name.trim(),
          origin: body.origin?.trim() || "Ch\xEDnh h\xE3ng",
          collections: Array.isArray(body.collections) ? body.collections : [],
          productGroups: Array.isArray(body.productGroups) ? body.productGroups : [],
          description: body.description?.trim() || "",
          logoUrl: isSafeMediaOrLinkUrl(body.logoUrl) ? body.logoUrl : void 0,
          isFeatured: body.isFeatured ?? false,
          sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : db.brands.length + 1,
          seo: body.seo ?? {
            seoTitle: `${body.name.trim()} | GPA Tools`,
            metaDescription: body.description?.trim() || "",
            slug,
            canonicalUrl: `/mua-sam-theo-thuong-hieu/${slug}`,
            metaRobots: "index,follow",
            focusKeywords: [body.name.trim()],
            ogTitle: body.name.trim(),
            ogDescription: body.description?.trim() || "",
            ogImage: "",
            imageAlt: body.name.trim(),
            schemaType: "CollectionPage"
          },
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        db.brands.push(item);
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "CREATE_BRAND",
          module: "brands",
          targetId: item.id,
          targetLabel: item.name,
          detail: `Th\xEAm th\u01B0\u01A1ng hi\u1EC7u "${item.name}".`
        });
        return item;
      });
      res.status(201).json({ item: created });
    }
  );
  router.put(
    "/brands/:id",
    requireAdminAuth,
    requirePermission("brands", "edit"),
    async (req, res) => {
      const body = req.body || {};
      if (!isSafeMediaOrLinkUrl(body.logoUrl)) {
        res.status(400).json({ error: "\u0110\u01B0\u1EDDng d\u1EABn logo th\u01B0\u01A1ng hi\u1EC7u kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const idx = db.brands.findIndex((b) => b.id === req.params.id);
          if (idx === -1) throw new Error("NOT_FOUND");
          const next = {
            ...db.brands[idx],
            ...body,
            id: db.brands[idx].id,
            updatedAt: (/* @__PURE__ */ new Date()).toISOString()
          };
          db.brands[idx] = next;
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "UPDATE_BRAND",
            module: "brands",
            targetId: next.id,
            targetLabel: next.name,
            detail: `C\u1EADp nh\u1EADt th\u01B0\u01A1ng hi\u1EC7u "${next.name}".`
          });
          return next;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y th\u01B0\u01A1ng hi\u1EC7u." });
      }
    }
  );
  router.delete(
    "/brands/:id",
    requireAdminAuth,
    requirePermission("brands", "delete"),
    async (req, res) => {
      try {
        await mutateDb((db) => {
          const idx = db.brands.findIndex((b) => b.id === req.params.id);
          if (idx === -1) throw new Error("NOT_FOUND");
          const [removed] = db.brands.splice(idx, 1);
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "DELETE_BRAND",
            module: "brands",
            targetId: removed.id,
            targetLabel: removed.name,
            detail: `X\xF3a th\u01B0\u01A1ng hi\u1EC7u "${removed.name}".`,
            severity: "warning"
          });
        });
        res.json({ ok: true });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y th\u01B0\u01A1ng hi\u1EC7u." });
      }
    }
  );
  router.get(
    "/orders",
    requireAdminAuth,
    requirePermission("orders", "view"),
    async (_req, res) => {
      const db = await getDb();
      res.json({ items: db.orders });
    }
  );
  router.post(
    "/orders",
    requireAdminAuth,
    requirePermission("orders", "create"),
    async (req, res) => {
      const body = req.body || {};
      if (!body.customerName?.trim() || !body.customerPhone?.trim() || !Array.isArray(body.items) || body.items.length === 0) {
        res.status(400).json({ error: "Th\xF4ng tin kh\xE1ch h\xE0ng v\xE0 \xEDt nh\u1EA5t 1 s\u1EA3n ph\u1EA9m l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      const created = await mutateDb((db) => {
        const now = (/* @__PURE__ */ new Date()).toISOString();
        const subtotal = body.items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
        const discount = Number(body.discountAmount ?? 0);
        const shippingFee = Number(body.shippingFee ?? 0);
        const total = Math.max(0, subtotal - discount + shippingFee);
        const orderCode = `GPA-${Math.floor(1e5 + Math.random() * 9e5)}`;
        const newOrder = {
          id: `ord-${Date.now()}`,
          orderCode,
          createdAt: now,
          updatedAt: now,
          customerId: body.customerId || `cust-${Date.now()}`,
          customerName: body.customerName.trim(),
          customerPhone: body.customerPhone.trim(),
          customerEmail: body.customerEmail?.trim(),
          shippingAddress: body.shippingAddress?.trim() || "Nh\u1EADn t\u1EA1i c\u1EEDa h\xE0ng GPA",
          items: body.items,
          couponCode: body.couponCode,
          discountAmount: discount,
          shippingFee,
          shippingCostByStore: Number(body.shippingCostByStore ?? 0),
          subtotal,
          total,
          paymentMethod: body.paymentMethod ?? "cod",
          paymentStatus: body.paymentStatus ?? "unpaid",
          orderStatus: body.orderStatus ?? "new",
          deliveryStatus: "Ch\u1EDD x\u1EED l\xFD",
          internalNote: body.internalNote?.trim() ?? "",
          assignedEmployeeId: req.adminUser.id,
          history: [
            {
              id: `oh-${Date.now()}`,
              at: now,
              actorName: req.adminUser.name,
              toStatus: body.orderStatus ?? "new",
              note: "T\u1EA1o \u0111\u01A1n h\xE0ng t\u1EEB h\u1EC7 th\u1ED1ng Admin"
            }
          ],
          isDemoData: true
        };
        db.orders.unshift(newOrder);
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "CREATE_ORDER",
          module: "orders",
          targetId: newOrder.id,
          targetLabel: newOrder.orderCode,
          detail: `T\u1EA1o \u0111\u01A1n h\xE0ng m\u1EDBi #${newOrder.orderCode}.`
        });
        return newOrder;
      });
      res.status(201).json({ item: created });
    }
  );
  router.patch(
    "/orders/:id/status",
    requireAdminAuth,
    requirePermission("orders", "edit"),
    async (req, res) => {
      const { orderStatus, paymentStatus, deliveryStatus, note } = req.body || {};
      if ((orderStatus === "refunded" || paymentStatus === "refunded") && !hasPermission(req.adminUser.effectivePermissions, "orders", "approve")) {
        res.status(403).json({
          error: "Ch\u1EC9 vai tr\xF2 c\xF3 quy\u1EC1n Ph\xEA duy\u1EC7t (approve) m\u1EDBi \u0111\u01B0\u1EE3c x\xE1c nh\u1EADn ho\xE0n ti\u1EC1n \u0111\u01A1n h\xE0ng."
        });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const order = db.orders.find((o) => o.id === req.params.id);
          if (!order) throw new Error("NOT_FOUND");
          const prevStatus = order.orderStatus;
          const now = (/* @__PURE__ */ new Date()).toISOString();
          if (orderStatus) order.orderStatus = orderStatus;
          if (paymentStatus) order.paymentStatus = paymentStatus;
          if (typeof deliveryStatus === "string") order.deliveryStatus = deliveryStatus;
          if (orderStatus === "refunded") {
            order.refundAmount = order.total;
            order.paymentStatus = "refunded";
          }
          order.updatedAt = now;
          order.history.unshift({
            id: `oh-${Date.now()}`,
            at: now,
            actorName: req.adminUser.name,
            fromStatus: prevStatus,
            toStatus: order.orderStatus,
            note: note?.trim() || "C\u1EADp nh\u1EADt tr\u1EA1ng th\xE1i x\u1EED l\xFD \u0111\u01A1n h\xE0ng"
          });
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "UPDATE_ORDER_STATUS",
            module: "orders",
            targetId: order.id,
            targetLabel: order.orderCode,
            detail: `\u0110\u01A1n #${order.orderCode}: ${prevStatus} \u2192 ${order.orderStatus} (TT: ${order.paymentStatus}).`,
            severity: order.orderStatus === "refunded" || order.orderStatus === "cancelled" ? "warning" : "info"
          });
          return order;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y \u0111\u01A1n h\xE0ng." });
      }
    }
  );
  router.patch(
    "/orders/:id/note",
    requireAdminAuth,
    requirePermission("orders", "edit"),
    async (req, res) => {
      const { internalNote } = req.body || {};
      try {
        const updated = await mutateDb((db) => {
          const order = db.orders.find((o) => o.id === req.params.id);
          if (!order) throw new Error("NOT_FOUND");
          order.internalNote = (internalNote ?? "").trim();
          order.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
          return order;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y \u0111\u01A1n h\xE0ng." });
      }
    }
  );
  router.get(
    "/customers",
    requireAdminAuth,
    requirePermission("customers", "view"),
    async (req, res) => {
      const db = await getDb();
      const canSeeFullPii = hasPermission(req.adminUser.effectivePermissions, "customers", "edit") || req.adminUser.roleId === "accountant";
      const items = db.customers.map(
        (c) => canSeeFullPii ? c : {
          ...c,
          phone: maskPhone(c.phone),
          email: c.email ? `***@${c.email.split("@")[1] ?? "***"}` : void 0
        }
      );
      res.json({ items, piiMasked: !canSeeFullPii });
    }
  );
  router.post(
    "/customers",
    requireAdminAuth,
    requirePermission("customers", "create"),
    async (req, res) => {
      const body = req.body || {};
      if (!body.name?.trim() || !body.phone?.trim()) {
        res.status(400).json({ error: "H\u1ECD t\xEAn v\xE0 s\u1ED1 \u0111i\u1EC7n tho\u1EA1i kh\xE1ch h\xE0ng l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      const created = await mutateDb((db) => {
        const item = {
          id: `cust-${Date.now()}`,
          name: body.name.trim(),
          phone: body.phone.trim(),
          email: body.email?.trim(),
          address: body.address?.trim() || "",
          group: body.group ?? "retail",
          companyName: body.companyName?.trim(),
          taxCode: body.taxCode?.trim(),
          totalOrders: 0,
          totalSpent: 0,
          avgOrderValue: 0,
          loyaltyPoints: 0,
          careLogs: [],
          internalNote: body.internalNote?.trim() ?? "",
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          isDemoData: true
        };
        db.customers.unshift(item);
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "CREATE_CUSTOMER",
          module: "customers",
          targetId: item.id,
          targetLabel: item.name,
          detail: `Th\xEAm kh\xE1ch h\xE0ng "${item.name}".`
        });
        return item;
      });
      res.status(201).json({ item: created });
    }
  );
  router.put(
    "/customers/:id",
    requireAdminAuth,
    requirePermission("customers", "edit"),
    async (req, res) => {
      const body = req.body || {};
      try {
        const updated = await mutateDb((db) => {
          const idx = db.customers.findIndex((c) => c.id === req.params.id);
          if (idx === -1) throw new Error("NOT_FOUND");
          const next = { ...db.customers[idx], ...body, id: db.customers[idx].id };
          db.customers[idx] = next;
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "UPDATE_CUSTOMER",
            module: "customers",
            targetId: next.id,
            targetLabel: next.name,
            detail: `C\u1EADp nh\u1EADt h\u1ED3 s\u01A1 kh\xE1ch h\xE0ng "${next.name}".`
          });
          return next;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y kh\xE1ch h\xE0ng." });
      }
    }
  );
  router.post(
    "/customers/:id/care-log",
    requireAdminAuth,
    requirePermission("customers", "edit"),
    async (req, res) => {
      const { channel, summary } = req.body || {};
      if (!summary?.trim()) {
        res.status(400).json({ error: "Vui l\xF2ng nh\u1EADp n\u1ED9i dung ch\u0103m s\xF3c kh\xE1ch h\xE0ng." });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const customer = db.customers.find((c) => c.id === req.params.id);
          if (!customer) throw new Error("NOT_FOUND");
          customer.careLogs.unshift({
            id: `care-${Date.now()}`,
            at: (/* @__PURE__ */ new Date()).toISOString(),
            staffName: req.adminUser.name,
            channel: channel ?? "phone",
            summary: summary.trim()
          });
          return customer;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y kh\xE1ch h\xE0ng." });
      }
    }
  );
  router.get(
    "/inventory",
    requireAdminAuth,
    requirePermission("inventory", "view"),
    async (_req, res) => {
      const db = await getDb();
      res.json({
        products: db.products,
        suppliers: db.suppliers,
        slips: db.inventorySlips
      });
    }
  );
  router.post(
    "/inventory/slips",
    requireAdminAuth,
    requirePermission("inventory", "create"),
    async (req, res) => {
      const { type, productId, quantity, unitCost, supplierId, reason } = req.body || {};
      if (!type || !productId || typeof quantity !== "number" || Number.isNaN(quantity)) {
        res.status(400).json({ error: "Lo\u1EA1i phi\u1EBFu, s\u1EA3n ph\u1EA9m v\xE0 s\u1ED1 l\u01B0\u1EE3ng h\u1EE3p l\u1EC7 l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      if (!reason || reason.trim().length < 3) {
        res.status(400).json({ error: "B\u1EAFt bu\u1ED9c ghi r\xF5 l\xFD do \u0111i\u1EC1u ch\u1EC9nh / nh\u1EADp xu\u1EA5t kho." });
        return;
      }
      try {
        const result = await mutateDb((db) => {
          const product = db.products.find((p) => p.id === productId);
          if (!product) throw new Error("PRODUCT_NOT_FOUND");
          const previousStock = product.stockQuantity;
          let newStock = previousStock;
          let quantityChange = quantity;
          if (type === "stock_in") {
            quantityChange = Math.abs(quantity);
            newStock = previousStock + quantityChange;
          } else if (type === "stock_out") {
            quantityChange = -Math.abs(quantity);
            newStock = Math.max(0, previousStock + quantityChange);
          } else if (type === "stocktake") {
            newStock = Math.max(0, quantity);
            quantityChange = newStock - previousStock;
          } else {
            newStock = Math.max(0, previousStock + quantity);
            quantityChange = newStock - previousStock;
          }
          product.stockQuantity = newStock;
          if (typeof unitCost === "number" && unitCost >= 0 && type === "stock_in") {
            product.costPrice = unitCost;
          }
          product.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
          const supplier = supplierId ? db.suppliers.find((s) => s.id === supplierId) : void 0;
          const prefix = type === "stock_in" ? "PN" : type === "stock_out" ? "PX" : type === "stocktake" ? "KK" : "DC";
          const slip = {
            id: `slip-${Date.now()}`,
            slipCode: `${prefix}-${Date.now().toString().slice(-6)}`,
            type,
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            quantityChange,
            previousStock,
            newStock,
            unitCost: typeof unitCost === "number" ? unitCost : product.costPrice,
            supplierId: supplier?.id,
            supplierName: supplier?.name,
            reason: reason.trim(),
            performedBy: req.adminUser.name,
            performedAt: (/* @__PURE__ */ new Date()).toISOString(),
            isDemoData: false
          };
          db.inventorySlips.unshift(slip);
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: `INVENTORY_${type.toUpperCase()}`,
            module: "inventory",
            targetId: product.id,
            targetLabel: product.sku,
            detail: `${slip.slipCode}: ${product.sku} t\u1ED3n ${previousStock} \u2192 ${newStock} (${reason.trim()}).`,
            severity: type === "adjustment" || type === "stocktake" ? "warning" : "info"
          });
          return { slip, product };
        });
        res.status(201).json(result);
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y s\u1EA3n ph\u1EA9m trong kho." });
      }
    }
  );
  router.post(
    "/inventory/suppliers",
    requireAdminAuth,
    requirePermission("inventory", "create"),
    async (req, res) => {
      const { name, contactName, phone, email, address, note } = req.body || {};
      if (!name?.trim() || !phone?.trim()) {
        res.status(400).json({ error: "T\xEAn nh\xE0 cung c\u1EA5p v\xE0 s\u1ED1 \u0111i\u1EC7n tho\u1EA1i l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      const created = await mutateDb((db) => {
        const sup = {
          id: `sup-${Date.now()}`,
          name: name.trim(),
          contactName: contactName?.trim() || name.trim(),
          phone: phone.trim(),
          email: email?.trim(),
          address: address?.trim() || "",
          note: note?.trim()
        };
        db.suppliers.unshift(sup);
        return sup;
      });
      res.status(201).json({ item: created });
    }
  );
  router.get(
    "/promotions",
    requireAdminAuth,
    requirePermission("promotions", "view"),
    async (_req, res) => {
      const db = await getDb();
      res.json({
        coupons: db.coupons,
        campaigns: db.campaigns,
        reviews: db.reviews
      });
    }
  );
  router.post(
    "/promotions/coupons",
    requireAdminAuth,
    requirePermission("promotions", "create"),
    async (req, res) => {
      const body = req.body || {};
      if (!body.code?.trim() || !body.name?.trim() || typeof body.discountValue !== "number" || body.discountValue <= 0) {
        res.status(400).json({ error: "M\xE3 gi\u1EA3m gi\xE1, t\xEAn ch\u01B0\u01A1ng tr\xECnh v\xE0 m\u1EE9c gi\u1EA3m h\u1EE3p l\u1EC7 l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      if (!isSafeMediaOrLinkUrl(body.ticketImageUrl) || !isSafeMediaOrLinkUrl(body.promoImageUrl)) {
        res.status(400).json({ error: "\u0110\u01B0\u1EDDng d\u1EABn \u1EA3nh v\xE9 khuy\u1EBFn m\xE3i ho\u1EB7c \u1EA3nh promotion kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      try {
        const created = await mutateDb((db) => {
          const code = body.code.trim().toUpperCase();
          if (db.coupons.some((c) => c.code === code)) throw new Error("DUP_CODE");
          const item = {
            id: `cp-${Date.now()}`,
            code,
            name: body.name.trim(),
            discountType: body.discountType ?? "fixed",
            discountValue: body.discountValue,
            minOrderValue: Math.max(0, Number(body.minOrderValue ?? 0)),
            usageLimit: Math.max(1, Number(body.usageLimit ?? 100)),
            usedCount: 0,
            scope: body.scope ?? "all",
            targetIds: Array.isArray(body.targetIds) ? body.targetIds : [],
            ticketImageUrl: body.ticketImageUrl?.trim() || void 0,
            promoImageUrl: body.promoImageUrl?.trim() || void 0,
            startAt: body.startAt || (/* @__PURE__ */ new Date()).toISOString(),
            endAt: body.endAt || new Date(Date.now() + 30 * 864e5).toISOString(),
            isActive: true,
            isDemoData: false
          };
          db.coupons.unshift(item);
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "CREATE_COUPON",
            module: "promotions",
            targetId: item.id,
            targetLabel: item.code,
            detail: `T\u1EA1o m\xE3 gi\u1EA3m gi\xE1 ${item.code}.`
          });
          return item;
        });
        res.status(201).json({ item: created });
      } catch {
        res.status(409).json({ error: "M\xE3 gi\u1EA3m gi\xE1 \u0111\xE3 t\u1ED3n t\u1EA1i." });
      }
    }
  );
  router.put(
    "/promotions/coupons/:id",
    requireAdminAuth,
    requirePermission("promotions", "edit"),
    async (req, res) => {
      const body = req.body || {};
      if (!isSafeMediaOrLinkUrl(body.ticketImageUrl) || !isSafeMediaOrLinkUrl(body.promoImageUrl)) {
        res.status(400).json({ error: "\u0110\u01B0\u1EDDng d\u1EABn \u1EA3nh v\xE9 khuy\u1EBFn m\xE3i ho\u1EB7c \u1EA3nh promotion kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const c = db.coupons.find((cp) => cp.id === req.params.id);
          if (!c) throw new Error("NOT_FOUND");
          if (body.code?.trim()) {
            const nextCode = body.code.trim().toUpperCase();
            if (db.coupons.some((other) => other.id !== c.id && other.code === nextCode)) {
              throw new Error("DUP_CODE");
            }
            c.code = nextCode;
          }
          if (body.name?.trim()) c.name = body.name.trim();
          if (body.discountType === "percent" || body.discountType === "fixed") {
            c.discountType = body.discountType;
          }
          if (typeof body.discountValue === "number" && body.discountValue > 0) {
            c.discountValue = body.discountValue;
          }
          if (typeof body.minOrderValue === "number" && body.minOrderValue >= 0) {
            c.minOrderValue = body.minOrderValue;
          }
          if (typeof body.usageLimit === "number" && body.usageLimit >= 1) {
            c.usageLimit = body.usageLimit;
          }
          if (body.scope) c.scope = body.scope;
          if (body.ticketImageUrl !== void 0) {
            c.ticketImageUrl = body.ticketImageUrl.trim() || void 0;
          }
          if (body.promoImageUrl !== void 0) {
            c.promoImageUrl = body.promoImageUrl.trim() || void 0;
          }
          if (typeof body.isActive === "boolean") c.isActive = body.isActive;
          return c;
        });
        res.json({ item: updated });
      } catch (err) {
        if (err instanceof Error && err.message === "DUP_CODE") {
          res.status(409).json({ error: "M\xE3 gi\u1EA3m gi\xE1 \u0111\xE3 t\u1ED3n t\u1EA1i." });
          return;
        }
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y m\xE3 gi\u1EA3m gi\xE1." });
      }
    }
  );
  router.patch(
    "/promotions/coupons/:id",
    requireAdminAuth,
    requirePermission("promotions", "edit"),
    async (req, res) => {
      try {
        const updated = await mutateDb((db) => {
          const c = db.coupons.find((cp) => cp.id === req.params.id);
          if (!c) throw new Error("NOT_FOUND");
          if (typeof req.body?.isActive === "boolean") c.isActive = req.body.isActive;
          return c;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y m\xE3 gi\u1EA3m gi\xE1." });
      }
    }
  );
  router.delete(
    "/promotions/coupons/:id",
    requireAdminAuth,
    requirePermission("promotions", "delete"),
    async (req, res) => {
      await mutateDb((db) => {
        db.coupons = db.coupons.filter((c) => c.id !== req.params.id);
      });
      res.json({ ok: true });
    }
  );
  router.post(
    "/promotions/campaigns",
    requireAdminAuth,
    requirePermission("promotions", "create"),
    async (req, res) => {
      const { name, bannerTitle, bannerImageUrl, ticketImageUrl, scopeLabel, startAt, endAt, isActive } = req.body || {};
      if (!name?.trim() || !bannerTitle?.trim()) {
        res.status(400).json({ error: "T\xEAn chi\u1EBFn d\u1ECBch v\xE0 ti\xEAu \u0111\u1EC1 banner l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      if (!isSafeMediaOrLinkUrl(bannerImageUrl) || !isSafeMediaOrLinkUrl(ticketImageUrl)) {
        res.status(400).json({ error: "\u0110\u01B0\u1EDDng d\u1EABn \u1EA3nh promotion ho\u1EB7c \u1EA3nh v\xE9 khuy\u1EBFn m\xE3i kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      const created = await mutateDb((db) => {
        const item = {
          id: `cmp-${Date.now()}`,
          name: name.trim(),
          bannerTitle: bannerTitle.trim(),
          bannerImageUrl: bannerImageUrl?.trim() || void 0,
          ticketImageUrl: ticketImageUrl?.trim() || void 0,
          scopeLabel: scopeLabel?.trim() || "To\xE0n c\u1EEDa h\xE0ng",
          startAt: startAt || (/* @__PURE__ */ new Date()).toISOString(),
          endAt: endAt || new Date(Date.now() + 14 * 864e5).toISOString(),
          isActive: isActive ?? true,
          isDemoData: false
        };
        db.campaigns.unshift(item);
        return item;
      });
      res.status(201).json({ item: created });
    }
  );
  router.put(
    "/promotions/campaigns/:id",
    requireAdminAuth,
    requirePermission("promotions", "edit"),
    async (req, res) => {
      const { name, bannerTitle, bannerImageUrl, ticketImageUrl, scopeLabel, startAt, endAt, isActive } = req.body || {};
      if (!isSafeMediaOrLinkUrl(bannerImageUrl) || !isSafeMediaOrLinkUrl(ticketImageUrl)) {
        res.status(400).json({ error: "\u0110\u01B0\u1EDDng d\u1EABn \u1EA3nh promotion ho\u1EB7c \u1EA3nh v\xE9 khuy\u1EBFn m\xE3i kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const cmp = db.campaigns.find((c) => c.id === req.params.id);
          if (!cmp) throw new Error("NOT_FOUND");
          if (name?.trim()) cmp.name = name.trim();
          if (bannerTitle?.trim()) cmp.bannerTitle = bannerTitle.trim();
          if (bannerImageUrl !== void 0) {
            cmp.bannerImageUrl = bannerImageUrl.trim() || void 0;
          }
          if (ticketImageUrl !== void 0) {
            cmp.ticketImageUrl = ticketImageUrl.trim() || void 0;
          }
          if (scopeLabel !== void 0) cmp.scopeLabel = scopeLabel.trim() || "To\xE0n c\u1EEDa h\xE0ng";
          if (startAt) cmp.startAt = startAt;
          if (endAt) cmp.endAt = endAt;
          if (typeof isActive === "boolean") cmp.isActive = isActive;
          return cmp;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y chi\u1EBFn d\u1ECBch." });
      }
    }
  );
  router.delete(
    "/promotions/campaigns/:id",
    requireAdminAuth,
    requirePermission("promotions", "delete"),
    async (req, res) => {
      await mutateDb((db) => {
        db.campaigns = db.campaigns.filter((c) => c.id !== req.params.id);
      });
      res.json({ ok: true });
    }
  );
  router.patch(
    "/promotions/reviews/:id",
    requireAdminAuth,
    requirePermission("promotions", "approve"),
    async (req, res) => {
      const { status } = req.body || {};
      if (!status || !["pending", "approved", "hidden"].includes(status)) {
        res.status(400).json({ error: "Tr\u1EA1ng th\xE1i \u0111\xE1nh gi\xE1 kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const rev = db.reviews.find((r) => r.id === req.params.id);
          if (!rev) throw new Error("NOT_FOUND");
          rev.status = status;
          return rev;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y \u0111\xE1nh gi\xE1." });
      }
    }
  );
  router.get(
    "/content",
    requireAdminAuth,
    requirePermission("content", "view"),
    async (_req, res) => {
      const db = await getDb();
      res.json({ items: [...db.contentBlocks].sort((a, b) => a.sortOrder - b.sortOrder) });
    }
  );
  router.post(
    "/content",
    requireAdminAuth,
    requirePermission("content", "create"),
    async (req, res) => {
      const body = req.body || {};
      if (!body.title?.trim() || !body.type) {
        res.status(400).json({ error: "Lo\u1EA1i kh\u1ED1i n\u1ED9i dung v\xE0 ti\xEAu \u0111\u1EC1 l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      if (containsUnsafeScript(body.title) || containsUnsafeScript(body.summary) || containsUnsafeScript(body.bodyText) || !isSafeMediaOrLinkUrl(body.linkUrl) || !isSafeMediaOrLinkUrl(body.imageUrl)) {
        res.status(400).json({
          error: "N\u1ED9i dung ch\u1EE9a m\xE3 k\u1ECBch b\u1EA3n (<script> / javascript:) ho\u1EB7c li\xEAn k\u1EBFt kh\xF4ng \u0111\u01B0\u1EE3c ph\xE9p."
        });
        return;
      }
      const created = await mutateDb((db) => {
        const item = {
          id: `cnt-${Date.now()}`,
          type: body.type,
          title: body.title.trim(),
          position: body.position?.trim() || "Trang ch\u1EE7",
          sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : db.contentBlocks.length + 1,
          isVisible: body.isVisible ?? true,
          startAt: body.startAt,
          endAt: body.endAt,
          summary: body.summary?.trim() || "",
          bodyText: body.bodyText?.trim() || "",
          linkUrl: body.linkUrl?.trim(),
          imageUrl: body.imageUrl?.trim(),
          ctaLabel: body.ctaLabel?.trim(),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedBy: req.adminUser.name
        };
        db.contentBlocks.push(item);
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "CREATE_CONTENT_BLOCK",
          module: "content",
          targetId: item.id,
          targetLabel: item.title,
          detail: `Th\xEAm kh\u1ED1i n\u1ED9i dung "${item.title}" (${item.type}).`
        });
        return item;
      });
      res.status(201).json({ item: created });
    }
  );
  router.put(
    "/content/:id",
    requireAdminAuth,
    requirePermission("content", "edit"),
    async (req, res) => {
      const body = req.body || {};
      if (containsUnsafeScript(body.title) || containsUnsafeScript(body.summary) || containsUnsafeScript(body.bodyText) || !isSafeMediaOrLinkUrl(body.linkUrl) || !isSafeMediaOrLinkUrl(body.imageUrl)) {
        res.status(400).json({
          error: "N\u1ED9i dung ch\u1EE9a m\xE3 k\u1ECBch b\u1EA3n (<script> / javascript:) ho\u1EB7c li\xEAn k\u1EBFt kh\xF4ng \u0111\u01B0\u1EE3c ph\xE9p."
        });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const idx = db.contentBlocks.findIndex((c) => c.id === req.params.id);
          if (idx === -1) throw new Error("NOT_FOUND");
          const next = {
            ...db.contentBlocks[idx],
            ...body,
            id: db.contentBlocks[idx].id,
            updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
            updatedBy: req.adminUser.name
          };
          db.contentBlocks[idx] = next;
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "UPDATE_CONTENT_BLOCK",
            module: "content",
            targetId: next.id,
            targetLabel: next.title,
            detail: `C\u1EADp nh\u1EADt n\u1ED9i dung "${next.title}".`
          });
          return next;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y kh\u1ED1i n\u1ED9i dung." });
      }
    }
  );
  router.delete(
    "/content/:id",
    requireAdminAuth,
    requirePermission("content", "delete"),
    async (req, res) => {
      await mutateDb((db) => {
        db.contentBlocks = db.contentBlocks.filter((c) => c.id !== req.params.id);
      });
      res.json({ ok: true });
    }
  );
  router.get(
    "/banners",
    requireAdminAuth,
    requirePermission("banners", "view"),
    async (_req, res) => {
      const db = await getDb();
      res.json({ items: [...db.banners].sort((a, b) => a.sortOrder - b.sortOrder) });
    }
  );
  router.post(
    "/banners",
    requireAdminAuth,
    requirePermission("banners", "create"),
    async (req, res) => {
      const body = req.body || {};
      if (!body.title?.trim()) {
        res.status(400).json({ error: "Ti\xEAu \u0111\u1EC1 banner l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      if (containsUnsafeScript(body.title) || containsUnsafeScript(body.eyebrow) || containsUnsafeScript(body.subtitle) || !isSafeMediaOrLinkUrl(body.imageUrl) || !isSafeMediaOrLinkUrl(body.linkUrl)) {
        res.status(400).json({ error: "N\u1ED9i dung banner ch\u1EE9a d\u1EEF li\u1EC7u ho\u1EB7c \u0111\u01B0\u1EDDng d\u1EABn kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      const created = await mutateDb((db) => {
        const item = {
          id: `bn-${Date.now()}`,
          title: body.title.trim(),
          eyebrow: body.eyebrow?.trim() || "\u01AFu \u0111\xE3i GPA",
          subtitle: body.subtitle?.trim() || "",
          imageUrl: body.imageUrl?.trim() || "",
          linkUrl: body.linkUrl?.trim() || "/",
          actionLabel: body.actionLabel?.trim() || "Kh\xE1m ph\xE1 ngay",
          position: body.position ?? "hero",
          targetCategoryId: body.targetCategoryId?.trim() || void 0,
          sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : db.banners.length + 1,
          isVisible: body.isVisible ?? true,
          startAt: body.startAt || void 0,
          endAt: body.endAt || void 0,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedBy: req.adminUser.name
        };
        db.banners.push(item);
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "CREATE_BANNER",
          module: "banners",
          targetId: item.id,
          targetLabel: item.title,
          detail: `Th\xEAm banner "${item.title}" (${item.position}).`
        });
        return item;
      });
      res.status(201).json({ item: created });
    }
  );
  router.put(
    "/banners/:id",
    requireAdminAuth,
    requirePermission("banners", "edit"),
    async (req, res) => {
      const body = req.body || {};
      if (containsUnsafeScript(body.title) || containsUnsafeScript(body.eyebrow) || containsUnsafeScript(body.subtitle) || !isSafeMediaOrLinkUrl(body.imageUrl) || !isSafeMediaOrLinkUrl(body.linkUrl)) {
        res.status(400).json({ error: "N\u1ED9i dung banner ch\u1EE9a d\u1EEF li\u1EC7u ho\u1EB7c \u0111\u01B0\u1EDDng d\u1EABn kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const idx = db.banners.findIndex((b) => b.id === req.params.id);
          if (idx === -1) throw new Error("NOT_FOUND");
          const next = {
            ...db.banners[idx],
            ...body,
            id: db.banners[idx].id,
            updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
            updatedBy: req.adminUser.name
          };
          db.banners[idx] = next;
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "UPDATE_BANNER",
            module: "banners",
            targetId: next.id,
            targetLabel: next.title,
            detail: `C\u1EADp nh\u1EADt banner "${next.title}".`
          });
          return next;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y banner." });
      }
    }
  );
  router.delete(
    "/banners/:id",
    requireAdminAuth,
    requirePermission("banners", "delete"),
    async (req, res) => {
      await mutateDb((db) => {
        const removed = db.banners.find((b) => b.id === req.params.id);
        db.banners = db.banners.filter((b) => b.id !== req.params.id);
        if (removed) {
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "DELETE_BANNER",
            module: "banners",
            targetId: removed.id,
            targetLabel: removed.title,
            detail: `X\xF3a banner "${removed.title}".`,
            severity: "warning"
          });
        }
      });
      res.json({ ok: true });
    }
  );
  router.get(
    "/articles",
    requireAdminAuth,
    requirePermission("articles", "view"),
    async (_req, res) => {
      const db = await getDb();
      res.json({ items: [...db.articles].sort((a, b) => a.sortOrder - b.sortOrder) });
    }
  );
  router.post(
    "/articles",
    requireAdminAuth,
    requirePermission("articles", "create"),
    async (req, res) => {
      const body = req.body || {};
      if (!body.title?.trim()) {
        res.status(400).json({ error: "Ti\xEAu \u0111\u1EC1 b\xE0i vi\u1EBFt l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      const contentList = Array.isArray(body.content) ? body.content.map((s) => String(s).trim()).filter(Boolean) : [];
      if (containsUnsafeScript(body.title) || containsUnsafeScript(body.summary) || contentList.some((p) => containsUnsafeScript(p)) || !isSafeMediaOrLinkUrl(body.thumbnailUrl)) {
        res.status(400).json({ error: "N\u1ED9i dung b\xE0i vi\u1EBFt ho\u1EB7c \u0111\u01B0\u1EDDng d\u1EABn \u1EA3nh kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      const created = await mutateDb((db) => {
        const title = body.title.trim();
        const item = {
          id: `art-${Date.now()}`,
          title,
          slug: body.slug?.trim() || toSlug(title),
          category: body.category === "news" ? "news" : "guide",
          tag: body.tag?.trim() || (body.category === "news" ? "Tin t\u1EE9c" : "K\u1EF9 thu\u1EADt"),
          readTime: body.readTime?.trim() || "4 ph\xFAt \u0111\u1ECDc",
          summary: body.summary?.trim() || "",
          content: contentList,
          thumbnailUrl: body.thumbnailUrl?.trim() || void 0,
          authorName: body.authorName?.trim() || req.adminUser.name,
          relatedProductId: body.relatedProductId?.trim() || void 0,
          publishedAt: body.publishedAt?.trim() || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
          sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : db.articles.length + 1,
          isPublished: body.isPublished ?? true,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedBy: req.adminUser.name
        };
        db.articles.unshift(item);
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "CREATE_ARTICLE",
          module: "articles",
          targetId: item.id,
          targetLabel: item.title,
          detail: `T\u1EA1o b\xE0i vi\u1EBFt "${item.title}" (${item.category}).`
        });
        return item;
      });
      res.status(201).json({ item: created });
    }
  );
  router.put(
    "/articles/:id",
    requireAdminAuth,
    requirePermission("articles", "edit"),
    async (req, res) => {
      const body = req.body || {};
      const contentList = Array.isArray(body.content) ? body.content.map((s) => String(s).trim()).filter(Boolean) : void 0;
      if (containsUnsafeScript(body.title) || containsUnsafeScript(body.summary) || contentList && contentList.some((p) => containsUnsafeScript(p)) || !isSafeMediaOrLinkUrl(body.thumbnailUrl)) {
        res.status(400).json({ error: "N\u1ED9i dung b\xE0i vi\u1EBFt ho\u1EB7c \u0111\u01B0\u1EDDng d\u1EABn \u1EA3nh kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const idx = db.articles.findIndex((a) => a.id === req.params.id);
          if (idx === -1) throw new Error("NOT_FOUND");
          const next = {
            ...db.articles[idx],
            ...body,
            ...contentList ? { content: contentList } : {},
            id: db.articles[idx].id,
            updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
            updatedBy: req.adminUser.name
          };
          db.articles[idx] = next;
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "UPDATE_ARTICLE",
            module: "articles",
            targetId: next.id,
            targetLabel: next.title,
            detail: `C\u1EADp nh\u1EADt b\xE0i vi\u1EBFt "${next.title}".`
          });
          return next;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y b\xE0i vi\u1EBFt." });
      }
    }
  );
  router.delete(
    "/articles/:id",
    requireAdminAuth,
    requirePermission("articles", "delete"),
    async (req, res) => {
      await mutateDb((db) => {
        const removed = db.articles.find((a) => a.id === req.params.id);
        db.articles = db.articles.filter((a) => a.id !== req.params.id);
        if (removed) {
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "DELETE_ARTICLE",
            module: "articles",
            targetId: removed.id,
            targetLabel: removed.title,
            detail: `X\xF3a b\xE0i vi\u1EBFt "${removed.title}".`,
            severity: "warning"
          });
        }
      });
      res.json({ ok: true });
    }
  );
  router.get(
    "/video-reviews",
    requireAdminAuth,
    requirePermission("video_reviews", "view"),
    async (_req, res) => {
      const db = await getDb();
      res.json({ items: [...db.videoReviews].sort((a, b) => a.sortOrder - b.sortOrder) });
    }
  );
  router.post(
    "/video-reviews",
    requireAdminAuth,
    requirePermission("video_reviews", "create"),
    async (req, res) => {
      const body = req.body || {};
      if (!body.title?.trim()) {
        res.status(400).json({ error: "Ti\xEAu \u0111\u1EC1 video review l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      const highlightsList = Array.isArray(body.highlights) ? body.highlights.map((s) => String(s).trim()).filter(Boolean) : [];
      if (containsUnsafeScript(body.title) || containsUnsafeScript(body.reviewer) || highlightsList.some((h) => containsUnsafeScript(h)) || !isSafeMediaOrLinkUrl(body.thumbnailUrl) || !isSafeMediaOrLinkUrl(body.videoUrl)) {
        res.status(400).json({ error: "Th\xF4ng tin video ho\u1EB7c \u0111\u01B0\u1EDDng d\u1EABn li\xEAn k\u1EBFt kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      const created = await mutateDb((db) => {
        const linkedProduct = body.productId ? db.products.find((p) => p.id === body.productId) : void 0;
        const item = {
          id: `vid-${Date.now()}`,
          title: body.title.trim(),
          platform: body.platform ?? "tiktok",
          reviewer: body.reviewer?.trim() || "@gpatools.review",
          videoUrl: body.videoUrl?.trim() || void 0,
          thumbnailUrl: body.thumbnailUrl?.trim() || linkedProduct?.imageUrl || void 0,
          duration: body.duration?.trim() || "01:00",
          viewsLabel: body.viewsLabel?.trim() || "0 l\u01B0\u1EE3t xem",
          likesLabel: body.likesLabel?.trim() || "0",
          productId: linkedProduct?.id || body.productId?.trim() || void 0,
          productName: linkedProduct?.name || body.productName?.trim() || void 0,
          highlights: highlightsList,
          sortOrder: typeof body.sortOrder === "number" ? body.sortOrder : db.videoReviews.length + 1,
          isPublished: body.isPublished ?? true,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedBy: req.adminUser.name
        };
        db.videoReviews.unshift(item);
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "CREATE_VIDEO_REVIEW",
          module: "video_reviews",
          targetId: item.id,
          targetLabel: item.title,
          detail: `Th\xEAm video review "${item.title}" (${item.platform}).`
        });
        return item;
      });
      res.status(201).json({ item: created });
    }
  );
  router.put(
    "/video-reviews/:id",
    requireAdminAuth,
    requirePermission("video_reviews", "edit"),
    async (req, res) => {
      const body = req.body || {};
      const highlightsList = Array.isArray(body.highlights) ? body.highlights.map((s) => String(s).trim()).filter(Boolean) : void 0;
      if (containsUnsafeScript(body.title) || containsUnsafeScript(body.reviewer) || highlightsList && highlightsList.some((h) => containsUnsafeScript(h)) || !isSafeMediaOrLinkUrl(body.thumbnailUrl) || !isSafeMediaOrLinkUrl(body.videoUrl)) {
        res.status(400).json({ error: "Th\xF4ng tin video ho\u1EB7c \u0111\u01B0\u1EDDng d\u1EABn li\xEAn k\u1EBFt kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const idx = db.videoReviews.findIndex((v) => v.id === req.params.id);
          if (idx === -1) throw new Error("NOT_FOUND");
          const linkedProduct = body.productId !== void 0 ? db.products.find((p) => p.id === body.productId) : void 0;
          const next = {
            ...db.videoReviews[idx],
            ...body,
            ...highlightsList ? { highlights: highlightsList } : {},
            ...body.productId !== void 0 ? {
              productId: linkedProduct?.id || body.productId?.trim() || void 0,
              productName: linkedProduct?.name || void 0
            } : {},
            id: db.videoReviews[idx].id,
            updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
            updatedBy: req.adminUser.name
          };
          db.videoReviews[idx] = next;
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "UPDATE_VIDEO_REVIEW",
            module: "video_reviews",
            targetId: next.id,
            targetLabel: next.title,
            detail: `C\u1EADp nh\u1EADt video review "${next.title}".`
          });
          return next;
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y video review." });
      }
    }
  );
  router.delete(
    "/video-reviews/:id",
    requireAdminAuth,
    requirePermission("video_reviews", "delete"),
    async (req, res) => {
      await mutateDb((db) => {
        const removed = db.videoReviews.find((v) => v.id === req.params.id);
        db.videoReviews = db.videoReviews.filter((v) => v.id !== req.params.id);
        if (removed) {
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "DELETE_VIDEO_REVIEW",
            module: "video_reviews",
            targetId: removed.id,
            targetLabel: removed.title,
            detail: `X\xF3a video review "${removed.title}".`,
            severity: "warning"
          });
        }
      });
      res.json({ ok: true });
    }
  );
  router.get(
    "/seo",
    requireAdminAuth,
    requirePermission("seo", "view"),
    async (_req, res) => {
      const db = await getDb();
      const fullAudit = buildFullSeoAudit(db);
      res.json({
        config: db.seoConfig,
        redirects: db.seoRedirects,
        entities: fullAudit.entities,
        savedPlans: db.seoPlans ?? [],
        audit: {
          duplicateTitles: fullAudit.duplicateTitles,
          missingDescriptions: fullAudit.missingDescriptions,
          missingImageAlt: fullAudit.missingImageAlt,
          invalidSlugs: fullAudit.invalidSlugs,
          totalIndexedPages: fullAudit.totalIndexedPages,
          summary: fullAudit.summary
        }
      });
    }
  );
  router.put(
    "/seo/config",
    requireAdminAuth,
    requirePermission("seo", "edit"),
    async (req, res) => {
      const body = req.body || {};
      if (containsUnsafeScript(body.siteName) || containsUnsafeScript(body.titleTemplate) || containsUnsafeScript(body.defaultDescription) || containsUnsafeScript(body.robotsTxt) || !isSafeMediaOrLinkUrl(body.defaultOgImage) || !isSafeMediaOrLinkUrl(body.siteUrl) || !isSafeMediaOrLinkUrl(body.gscPropertyUrl)) {
        res.status(400).json({ error: "C\u1EA5u h\xECnh SEO ch\u1EE9a n\u1ED9i dung ho\u1EB7c \u0111\u01B0\u1EDDng d\u1EABn kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      const updated = await mutateDb((db) => {
        db.seoConfig = {
          ...db.seoConfig,
          ...body,
          savedKeywords: Array.isArray(body.savedKeywords) ? body.savedKeywords.map((k) => String(k).trim()).filter(Boolean) : db.seoConfig.savedKeywords,
          lastSitemapGeneratedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "UPDATE_SEO_CONFIG",
          module: "seo",
          detail: "C\u1EADp nh\u1EADt c\u1EA5u h\xECnh SEO t\u1ED5ng th\u1EC3, Schema.org, robots.txt & sitemap."
        });
        return db.seoConfig;
      });
      res.json({ config: updated });
    }
  );
  router.put(
    "/seo/entity/:entityType/:id",
    requireAdminAuth,
    requirePermission("seo", "edit"),
    async (req, res) => {
      const entityType = req.params.entityType;
      const { id } = req.params;
      if (!["product", "category", "brand", "article"].includes(entityType)) {
        res.status(400).json({ error: "Lo\u1EA1i trang SEO kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      const body = req.body || {};
      if (containsUnsafeScript(body.seoTitle) || containsUnsafeScript(body.metaDescription) || containsUnsafeScript(body.ogTitle) || containsUnsafeScript(body.ogDescription) || containsUnsafeScript(body.imageAlt) || !isSafeMediaOrLinkUrl(body.ogImage) || !isSafeMediaOrLinkUrl(body.canonicalUrl)) {
        res.status(400).json({ error: "D\u1EEF li\u1EC7u SEO ho\u1EB7c \u0111\u01B0\u1EDDng d\u1EABn \u1EA3nh OG/Canonical kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      const normalizedSlug = body.slug !== void 0 ? toSlug(body.slug) : void 0;
      if (normalizedSlug !== void 0 && !/^[a-z0-9-]+$/.test(normalizedSlug)) {
        res.status(400).json({ error: 'Slug URL ch\u1EC9 \u0111\u01B0\u1EE3c ch\u1EE9a ch\u1EEF th\u01B0\u1EDDng kh\xF4ng d\u1EA5u, s\u1ED1 v\xE0 d\u1EA5u "-".' });
        return;
      }
      try {
        const result = await mutateDb((db) => {
          const now = (/* @__PURE__ */ new Date()).toISOString();
          const cleanKeywords = Array.isArray(body.focusKeywords) ? body.focusKeywords.map((k) => String(k).trim()).filter(Boolean) : void 0;
          if (entityType === "product") {
            const idx2 = db.products.findIndex((p2) => p2.id === id);
            if (idx2 === -1) throw new Error("NOT_FOUND");
            const prev2 = db.products[idx2];
            const nextSlug2 = normalizedSlug || prev2.slug;
            const nextSeo2 = {
              ...prev2.seo,
              ...body,
              slug: nextSlug2,
              focusKeywords: cleanKeywords ?? prev2.seo.focusKeywords
            };
            db.products[idx2] = { ...prev2, slug: nextSlug2, seo: nextSeo2, updatedAt: now };
            appendActivityLog(db, {
              actorId: req.adminUser.id,
              actorName: req.adminUser.name,
              actorRole: req.adminUser.roleId,
              action: "TUNE_PRODUCT_SEO",
              module: "seo",
              targetId: prev2.id,
              targetLabel: prev2.sku,
              detail: `Tinh ch\u1EC9nh SEO s\u1EA3n ph\u1EA9m "${prev2.name}" (/${nextSlug2}).`
            });
            const p = db.products[idx2];
            return {
              entity: evaluateSeoEntity({
                entityType: "product",
                id: p.id,
                name: p.name,
                subLabel: `${p.brand} \xB7 ${p.sku}`,
                imageUrl: p.imageUrl,
                urlPath: `/${p.categoryId}/${p.slug}`,
                isPublished: p.isPublished,
                seo: p.seo,
                slugValue: p.slug
              }),
              audit: buildFullSeoAudit(db)
            };
          }
          if (entityType === "category") {
            const idx2 = db.categories.findIndex((c2) => c2.id === id);
            if (idx2 === -1) throw new Error("NOT_FOUND");
            const prev2 = db.categories[idx2];
            const nextSlug2 = normalizedSlug || prev2.slug;
            const nextSeo2 = {
              ...prev2.seo,
              ...body,
              slug: nextSlug2,
              focusKeywords: cleanKeywords ?? prev2.seo.focusKeywords
            };
            db.categories[idx2] = { ...prev2, slug: nextSlug2, seo: nextSeo2, updatedAt: now };
            appendActivityLog(db, {
              actorId: req.adminUser.id,
              actorName: req.adminUser.name,
              actorRole: req.adminUser.roleId,
              action: "TUNE_CATEGORY_SEO",
              module: "seo",
              targetId: prev2.id,
              targetLabel: prev2.name,
              detail: `Tinh ch\u1EC9nh SEO danh m\u1EE5c "${prev2.name}" (/${nextSlug2}).`
            });
            const c = db.categories[idx2];
            return {
              entity: evaluateSeoEntity({
                entityType: "category",
                id: c.id,
                name: c.name,
                subLabel: `Danh m\u1EE5c c\u1EA5p ${c.level}`,
                imageUrl: c.imageUrl,
                urlPath: `/${c.slug}`,
                isPublished: c.isVisible,
                seo: c.seo,
                slugValue: c.slug
              }),
              audit: buildFullSeoAudit(db)
            };
          }
          if (entityType === "brand") {
            const idx2 = db.brands.findIndex((b2) => b2.id === id);
            if (idx2 === -1) throw new Error("NOT_FOUND");
            const prev2 = db.brands[idx2];
            const nextSlug2 = normalizedSlug || prev2.slug;
            const nextSeo2 = {
              ...prev2.seo,
              ...body,
              slug: nextSlug2,
              focusKeywords: cleanKeywords ?? prev2.seo.focusKeywords
            };
            db.brands[idx2] = { ...prev2, slug: nextSlug2, seo: nextSeo2, updatedAt: now };
            appendActivityLog(db, {
              actorId: req.adminUser.id,
              actorName: req.adminUser.name,
              actorRole: req.adminUser.roleId,
              action: "TUNE_BRAND_SEO",
              module: "seo",
              targetId: prev2.id,
              targetLabel: prev2.name,
              detail: `Tinh ch\u1EC9nh SEO th\u01B0\u01A1ng hi\u1EC7u "${prev2.name}" (/${nextSlug2}).`
            });
            const b = db.brands[idx2];
            return {
              entity: evaluateSeoEntity({
                entityType: "brand",
                id: b.id,
                name: b.name,
                subLabel: `Th\u01B0\u01A1ng hi\u1EC7u \xB7 ${b.origin}`,
                imageUrl: b.logoUrl,
                urlPath: `/mua-sam-theo-thuong-hieu/${b.slug}`,
                isPublished: true,
                seo: b.seo,
                slugValue: b.slug
              }),
              audit: buildFullSeoAudit(db)
            };
          }
          const idx = db.articles.findIndex((a2) => a2.id === id);
          if (idx === -1) throw new Error("NOT_FOUND");
          const prev = db.articles[idx];
          const prevSeo = prev.seo ?? buildArticleFallbackSeo(prev);
          const nextSlug = normalizedSlug || prev.slug;
          const nextSeo = {
            ...prevSeo,
            ...body,
            slug: nextSlug,
            focusKeywords: cleanKeywords ?? prevSeo.focusKeywords
          };
          db.articles[idx] = {
            ...prev,
            slug: nextSlug,
            seo: nextSeo,
            updatedAt: now,
            updatedBy: req.adminUser.name
          };
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "TUNE_ARTICLE_SEO",
            module: "seo",
            targetId: prev.id,
            targetLabel: prev.title,
            detail: `Tinh ch\u1EC9nh SEO b\xE0i vi\u1EBFt "${prev.title}" (/${nextSlug}).`
          });
          const a = db.articles[idx];
          return {
            entity: evaluateSeoEntity({
              entityType: "article",
              id: a.id,
              name: a.title,
              subLabel: a.category === "news" ? `Tin t\u1EE9c \xB7 ${a.tag}` : `Ki\u1EBFn th\u1EE9c \xB7 ${a.tag}`,
              imageUrl: a.thumbnailUrl,
              urlPath: `/bai-viet/${a.slug}`,
              isPublished: a.isPublished,
              seo: a.seo ?? buildArticleFallbackSeo(a),
              slugValue: a.slug
            }),
            audit: buildFullSeoAudit(db)
          };
        });
        res.json({
          entity: result.entity,
          audit: {
            duplicateTitles: result.audit.duplicateTitles,
            missingDescriptions: result.audit.missingDescriptions,
            missingImageAlt: result.audit.missingImageAlt,
            invalidSlugs: result.audit.invalidSlugs,
            totalIndexedPages: result.audit.totalIndexedPages,
            summary: result.audit.summary
          }
        });
      } catch (err) {
        if (err instanceof Error && err.message === "NOT_FOUND") {
          res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y trang c\u1EA7n tinh ch\u1EC9nh SEO." });
          return;
        }
        res.status(500).json({ error: "Kh\xF4ng th\u1EC3 c\u1EADp nh\u1EADt c\u1EA5u h\xECnh SEO cho trang n\xE0y." });
      }
    }
  );
  router.get(
    "/seo/sitemap-preview",
    requireAdminAuth,
    requirePermission("seo", "view"),
    async (_req, res) => {
      const db = await getDb();
      const { xml, urlCount } = buildSitemapXml(db);
      res.json({ xml, urlCount });
    }
  );
  router.post(
    "/seo/research",
    requireAdminAuth,
    requirePermission("seo", "edit"),
    async (req, res) => {
      const { keyword, niche, targetType, targetId } = req.body || {};
      const cleanKeyword = typeof keyword === "string" ? keyword.trim() : "";
      if (!cleanKeyword) {
        res.status(400).json({ error: "Vui l\xF2ng nh\u1EADp t\u1EEB kh\xF3a ho\u1EB7c ch\u1EE7 \u0111\u1EC1 c\u1EA7n nghi\xEAn c\u1EE9u Top 6." });
        return;
      }
      if (containsUnsafeScript(cleanKeyword) || containsUnsafeScript(niche)) {
        res.status(400).json({ error: "T\u1EEB kh\xF3a ho\u1EB7c m\xF4 t\u1EA3 ng\xE1ch ch\u1EE9a k\xFD t\u1EF1 kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      try {
        const db = await getDb();
        const resolvedTargetType = targetType && ["product", "category", "brand", "article"].includes(targetType) ? targetType : "global";
        let targetName = "Trang ch\u1EE7 GPA Tools";
        let currentTitle = db.seoConfig.titleTemplate.replace("%s", "Trang ch\u1EE7");
        let currentDescription = db.seoConfig.defaultDescription;
        let currentSlug = "/";
        if (resolvedTargetType === "product" && targetId) {
          const found = db.products.find((p) => p.id === targetId);
          if (found) {
            targetName = found.name;
            currentTitle = found.seo.seoTitle;
            currentDescription = found.seo.metaDescription;
            currentSlug = `/${found.categoryId}/${found.slug}`;
          }
        } else if (resolvedTargetType === "category" && targetId) {
          const found = db.categories.find((c) => c.id === targetId);
          if (found) {
            targetName = found.name;
            currentTitle = found.seo.seoTitle;
            currentDescription = found.seo.metaDescription;
            currentSlug = `/${found.slug}`;
          }
        } else if (resolvedTargetType === "brand" && targetId) {
          const found = db.brands.find((b) => b.id === targetId);
          if (found) {
            targetName = found.name;
            currentTitle = found.seo.seoTitle;
            currentDescription = found.seo.metaDescription;
            currentSlug = `/mua-sam-theo-thuong-hieu/${found.slug}`;
          }
        } else if (resolvedTargetType === "article" && targetId) {
          const found = db.articles.find((a) => a.id === targetId);
          if (found) {
            const artSeo = found.seo ?? buildArticleFallbackSeo(found);
            targetName = found.title;
            currentTitle = artSeo.seoTitle;
            currentDescription = artSeo.metaDescription;
            currentSlug = `/bai-viet/${found.slug}`;
          }
        }
        const plan = await analyzeSeoWithGoogleSearch({
          keyword: cleanKeyword,
          niche: niche?.trim() || "D\u1EE5ng c\u1EE5 c\u1EA7m tay, m\xE1y khoan, thi\u1EBFt b\u1ECB k\u1EF9 thu\u1EADt c\xF4ng nghi\u1EC7p t\u1EA1i Vi\u1EC7t Nam",
          targetType: resolvedTargetType,
          targetId: targetId?.trim() || void 0,
          targetName,
          currentTitle,
          currentDescription,
          currentSlug,
          analyzedBy: req.adminUser.name
        });
        const plans = await mutateDb((mutableDb) => {
          if (!Array.isArray(mutableDb.seoPlans)) mutableDb.seoPlans = [];
          mutableDb.seoPlans.unshift(plan);
          mutableDb.seoPlans = mutableDb.seoPlans.slice(0, 12);
          const tracked = new Set(mutableDb.seoConfig.savedKeywords ?? []);
          tracked.add(cleanKeyword);
          mutableDb.seoConfig.savedKeywords = Array.from(tracked).slice(0, 30);
          appendActivityLog(mutableDb, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "SEO_RESEARCH_TOP6",
            module: "seo",
            targetId: plan.id,
            targetLabel: cleanKeyword,
            detail: `Ph\xE2n t\xEDch t\u1EEB kh\xF3a "${cleanKeyword}" & ${plan.competitors.length} \u0111\u1ED1i th\u1EE7 c\xF9ng ng\xE1ch qua Google Search.`
          });
          return mutableDb.seoPlans;
        });
        res.json({ plan, plans });
      } catch (err) {
        const statusCode = typeof err === "object" && err !== null && "statusCode" in err ? Number(err.statusCode) || 500 : 500;
        const message = err instanceof Error ? err.message : "Kh\xF4ng th\u1EC3 ph\xE2n t\xEDch t\u1EEB kh\xF3a v\xE0 \u0111\u1ED1i th\u1EE7 SEO v\xE0o l\xFAc n\xE0y.";
        res.status(statusCode).json({ error: message });
      }
    }
  );
  router.delete(
    "/seo/plans/:id",
    requireAdminAuth,
    requirePermission("seo", "delete"),
    async (req, res) => {
      const plans = await mutateDb((db) => {
        db.seoPlans = (db.seoPlans ?? []).filter((p) => p.id !== req.params.id);
        return db.seoPlans;
      });
      res.json({ plans });
    }
  );
  router.post(
    "/seo/redirects",
    requireAdminAuth,
    requirePermission("seo", "create"),
    async (req, res) => {
      const { fromPath, toPath, statusCode } = req.body || {};
      if (!fromPath?.startsWith("/") || !toPath?.startsWith("/")) {
        res.status(400).json({ error: '\u0110\u01B0\u1EDDng d\u1EABn ngu\u1ED3n v\xE0 \u0111\xEDch ph\u1EA3i b\u1EAFt \u0111\u1EA7u b\u1EB1ng k\xFD t\u1EF1 "/".' });
        return;
      }
      const created = await mutateDb((db) => {
        const rule = {
          id: `red-${Date.now()}`,
          fromPath: fromPath.trim(),
          toPath: toPath.trim(),
          statusCode: statusCode === 302 ? 302 : 301,
          isActive: true,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        db.seoRedirects.unshift(rule);
        return rule;
      });
      res.status(201).json({ item: created });
    }
  );
  router.delete(
    "/seo/redirects/:id",
    requireAdminAuth,
    requirePermission("seo", "delete"),
    async (req, res) => {
      await mutateDb((db) => {
        db.seoRedirects = db.seoRedirects.filter((r) => r.id !== req.params.id);
      });
      res.json({ ok: true });
    }
  );
  router.get(
    "/finance",
    requireAdminAuth,
    requirePermission("finance", "view"),
    async (req, res) => {
      const db = await getDb();
      const range = typeof req.query.range === "string" ? req.query.range : "30d";
      const from = typeof req.query.from === "string" ? req.query.from : void 0;
      const to = typeof req.query.to === "string" ? req.query.to : void 0;
      const summary = computeFinanceAndDashboard(db, range, from, to);
      const paymentBreakdown = ["cash", "bank_transfer", "cod", "gateway"].map((method) => {
        const matching = summary.ordersInRange.filter((o) => o.paymentMethod === method);
        return {
          method,
          count: matching.length,
          paidAmount: matching.filter((o) => o.paymentStatus === "paid").reduce((s, o) => s + o.total, 0),
          pendingAmount: matching.filter((o) => o.paymentStatus === "unpaid" || o.paymentStatus === "pending_reconcile").reduce((s, o) => s + o.total, 0),
          refundedAmount: matching.filter((o) => o.paymentStatus === "refunded").reduce((s, o) => s + (o.refundAmount ?? o.total), 0)
        };
      });
      res.json({
        summary,
        paymentBreakdown,
        expenses: db.expenses
      });
    }
  );
  router.post(
    "/finance/expenses",
    requireAdminAuth,
    requirePermission("finance", "create"),
    async (req, res) => {
      const { date, category, title, amount, note } = req.body || {};
      if (!title?.trim() || typeof amount !== "number" || amount < 0) {
        res.status(400).json({ error: "T\xEAn kho\u1EA3n chi v\xE0 s\u1ED1 ti\u1EC1n h\u1EE3p l\u1EC7 l\xE0 b\u1EAFt bu\u1ED9c." });
        return;
      }
      const created = await mutateDb((db) => {
        const entry = {
          id: `exp-${Date.now()}`,
          date: date || (/* @__PURE__ */ new Date()).toISOString(),
          category: category ?? "operating",
          title: title.trim(),
          amount,
          note: note?.trim(),
          createdBy: req.adminUser.name,
          isDemoData: false
        };
        db.expenses.unshift(entry);
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "CREATE_EXPENSE",
          module: "finance",
          targetId: entry.id,
          targetLabel: entry.title,
          detail: `Ghi nh\u1EADn chi ph\xED "${entry.title}" (${entry.amount}\u0111).`
        });
        return entry;
      });
      res.status(201).json({ item: created });
    }
  );
  router.delete(
    "/finance/expenses/:id",
    requireAdminAuth,
    requirePermission("finance", "delete"),
    async (req, res) => {
      await mutateDb((db) => {
        db.expenses = db.expenses.filter((e) => e.id !== req.params.id);
      });
      res.json({ ok: true });
    }
  );
  router.get(
    "/reports",
    requireAdminAuth,
    requirePermission("reports", "view"),
    async (req, res) => {
      const db = await getDb();
      const range = typeof req.query.range === "string" ? req.query.range : "30d";
      const financeSummary = computeFinanceAndDashboard(db, range);
      const employeeStats = db.employees.map((e) => {
        const handledOrders = db.orders.filter((o) => o.assignedEmployeeId === e.id);
        return {
          id: e.id,
          name: e.name,
          roleId: e.roleId,
          ordersHandled: handledOrders.length,
          revenueHandled: handledOrders.filter((o) => o.orderStatus !== "cancelled").reduce((s, o) => s + o.total, 0)
        };
      });
      const inventoryValuation = db.products.reduce(
        (acc, p) => {
          acc.totalUnits += p.stockQuantity;
          acc.retailValue += p.stockQuantity * p.price;
          if (p.costPrice !== null) {
            acc.costValue += p.stockQuantity * p.costPrice;
          } else {
            acc.missingCostSkus += 1;
          }
          return acc;
        },
        { totalUnits: 0, retailValue: 0, costValue: 0, missingCostSkus: 0 }
      );
      res.json({
        financeSummary,
        employeeStats,
        inventoryValuation,
        topCustomers: [...db.customers].sort((a, b) => b.totalSpent - a.totalSpent).slice(0, 10),
        topSellingProducts: [...db.products].sort((a, b) => b.salesCount - a.salesCount).slice(0, 10)
      });
    }
  );
  router.get(
    "/analytics",
    requireAdminAuth,
    requirePermission("analytics", "view"),
    async (_req, res) => {
      const db = await getDb();
      const isConnected = db.analyticsConfig.ga4Connected;
      res.json({
        config: db.analyticsConfig,
        snapshot: {
          isConnected,
          dataSourceLabel: isConnected ? `\u0110\xE3 c\u1EA5u h\xECnh GA4 (${db.analyticsConfig.ga4MeasurementId}) \u2014 c\u1EA7n k\u1EBFt n\u1ED1i Google Analytics Data API ph\xEDa server \u0111\u1EC3 l\u1EA5y s\u1ED1 li\u1EC7u th\u1EF1c t\u1EBF.` : "Ch\u01B0a k\u1EBFt n\u1ED1i Google Analytics 4 / Search Console \u2014 kh\xF4ng t\u1EA1o s\u1ED1 l\u01B0\u1EE3t truy c\u1EADp gi\u1EA3.",
          visits: 0,
          uniqueUsers: 0,
          sessions: 0,
          pageViews: 0,
          bounceRatePercent: null,
          avgEngagementSeconds: 0,
          searchEvents: 0,
          addToCartEvents: 0,
          beginCheckoutEvents: 0,
          purchaseEvents: db.orders.filter((o) => o.orderStatus !== "cancelled").length,
          topPages: [],
          trafficSources: [],
          devices: [],
          browsers: [],
          regions: []
        }
      });
    }
  );
  router.put(
    "/analytics/config",
    requireAdminAuth,
    requirePermission("analytics", "edit"),
    async (req, res) => {
      const { ga4MeasurementId, gtmContainerId, gscConnected } = req.body || {};
      const updated = await mutateDb((db) => {
        const ga4Id = (ga4MeasurementId ?? "").trim();
        const gtmId = (gtmContainerId ?? "").trim();
        db.analyticsConfig = {
          ga4MeasurementId: ga4Id,
          ga4Connected: Boolean(ga4Id && /^G-[A-Z0-9]+$/i.test(ga4Id)),
          gtmContainerId: gtmId,
          gtmConnected: Boolean(gtmId && /^GTM-[A-Z0-9]+$/i.test(gtmId)),
          gscConnected: Boolean(gscConnected)
        };
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "UPDATE_ANALYTICS_CONFIG",
          module: "analytics",
          detail: "C\u1EADp nh\u1EADt c\u1EA5u h\xECnh GA4 / GTM / Search Console."
        });
        return db.analyticsConfig;
      });
      res.json({ config: updated });
    }
  );
  router.get(
    "/employees",
    requireAdminAuth,
    requirePermission("employees", "view"),
    async (_req, res) => {
      const db = await getDb();
      res.json({
        items: db.employees.map(sanitizeEmployee),
        modules: ADMIN_MODULE_LABELS,
        actions: ALL_PERMISSION_ACTIONS
      });
    }
  );
  router.post(
    "/employees",
    requireAdminAuth,
    requirePermission("employees", "create"),
    async (req, res) => {
      const { name, email, phone, roleId, password, customPermissions } = req.body || {};
      if (!name?.trim() || !email?.trim() || !roleId || !password || password.length < 8) {
        res.status(400).json({
          error: "H\u1ECD t\xEAn, email, vai tr\xF2 v\xE0 m\u1EADt kh\u1EA9u t\u1ED1i thi\u1EC3u 8 k\xFD t\u1EF1 l\xE0 b\u1EAFt bu\u1ED9c."
        });
        return;
      }
      if (roleId === "super_admin" && req.adminUser.roleId !== "super_admin") {
        res.status(403).json({ error: "Ch\u1EC9 Super Admin m\u1EDBi \u0111\u01B0\u1EE3c ph\xE9p t\u1EA1o t\xE0i kho\u1EA3n Super Admin." });
        return;
      }
      try {
        const created = await mutateDb((db) => {
          const lowerEmail = email.trim().toLowerCase();
          if (db.employees.some((e) => e.email.toLowerCase() === lowerEmail)) {
            throw new Error("DUP_EMAIL");
          }
          const emp = {
            id: `emp-${Date.now()}`,
            name: name.trim(),
            email: lowerEmail,
            phone: phone?.trim() || "",
            roleId,
            customPermissions,
            isActive: true,
            createdAt: (/* @__PURE__ */ new Date()).toISOString(),
            passwordHash: hashPassword(password)
          };
          db.employees.push(emp);
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "CREATE_EMPLOYEE",
            module: "employees",
            targetId: emp.id,
            targetLabel: emp.email,
            detail: `T\u1EA1o t\xE0i kho\u1EA3n nh\xE2n vi\xEAn "${emp.name}" v\u1EDBi vai tr\xF2 ${emp.roleId}.`,
            severity: "warning"
          });
          return sanitizeEmployee(emp);
        });
        res.status(201).json({ item: created });
      } catch {
        res.status(409).json({ error: "Email nh\xE2n vi\xEAn \u0111\xE3 t\u1ED3n t\u1EA1i." });
      }
    }
  );
  router.put(
    "/employees/:id",
    requireAdminAuth,
    requirePermission("employees", "edit"),
    async (req, res) => {
      const { name, phone, roleId, isActive, customPermissions } = req.body || {};
      if (roleId === "super_admin" && req.adminUser.roleId !== "super_admin") {
        res.status(403).json({ error: "Ch\u1EC9 Super Admin m\u1EDBi \u0111\u01B0\u1EE3c ph\xE9p g\xE1n vai tr\xF2 Super Admin." });
        return;
      }
      try {
        const updated = await mutateDb((db) => {
          const emp = db.employees.find((e) => e.id === req.params.id);
          if (!emp) throw new Error("NOT_FOUND");
          if (name?.trim()) emp.name = name.trim();
          if (typeof phone === "string") emp.phone = phone.trim();
          if (roleId) emp.roleId = roleId;
          if (typeof isActive === "boolean") emp.isActive = isActive;
          if (customPermissions !== void 0) emp.customPermissions = customPermissions;
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "UPDATE_EMPLOYEE_RBAC",
            module: "employees",
            targetId: emp.id,
            targetLabel: emp.email,
            detail: `C\u1EADp nh\u1EADt quy\u1EC1n/tr\u1EA1ng th\xE1i nh\xE2n vi\xEAn "${emp.name}" (Role: ${emp.roleId}, Active: ${emp.isActive}).`,
            severity: "warning"
          });
          return sanitizeEmployee(emp);
        });
        res.json({ item: updated });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y nh\xE2n vi\xEAn." });
      }
    }
  );
  router.patch(
    "/employees/:id/password",
    requireAdminAuth,
    requirePermission("employees", "edit"),
    async (req, res) => {
      const { newPassword } = req.body || {};
      if (!newPassword || newPassword.length < 8) {
        res.status(400).json({ error: "M\u1EADt kh\u1EA9u m\u1EDBi ph\u1EA3i c\xF3 t\u1ED1i thi\u1EC3u 8 k\xFD t\u1EF1." });
        return;
      }
      try {
        await mutateDb((db) => {
          const emp = db.employees.find((e) => e.id === req.params.id);
          if (!emp) throw new Error("NOT_FOUND");
          emp.passwordHash = hashPassword(newPassword);
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "RESET_EMPLOYEE_PASSWORD",
            module: "employees",
            targetId: emp.id,
            targetLabel: emp.email,
            detail: `\u0110\u1EB7t l\u1EA1i m\u1EADt kh\u1EA9u cho nh\xE2n vi\xEAn "${emp.name}".`,
            severity: "critical"
          });
        });
        res.json({ ok: true });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y nh\xE2n vi\xEAn." });
      }
    }
  );
  router.delete(
    "/employees/:id",
    requireAdminAuth,
    requirePermission("employees", "delete"),
    async (req, res) => {
      if (req.params.id === req.adminUser.id) {
        res.status(400).json({ error: "Kh\xF4ng th\u1EC3 t\u1EF1 x\xF3a t\xE0i kho\u1EA3n \u0111ang \u0111\u0103ng nh\u1EADp." });
        return;
      }
      try {
        await mutateDb((db) => {
          const idx = db.employees.findIndex((e) => e.id === req.params.id);
          if (idx === -1) throw new Error("NOT_FOUND");
          const [removed] = db.employees.splice(idx, 1);
          appendActivityLog(db, {
            actorId: req.adminUser.id,
            actorName: req.adminUser.name,
            actorRole: req.adminUser.roleId,
            action: "DELETE_EMPLOYEE",
            module: "employees",
            targetId: removed.id,
            targetLabel: removed.email,
            detail: `X\xF3a t\xE0i kho\u1EA3n nh\xE2n vi\xEAn "${removed.name}".`,
            severity: "critical"
          });
        });
        res.json({ ok: true });
      } catch {
        res.status(404).json({ error: "Kh\xF4ng t\xECm th\u1EA5y nh\xE2n vi\xEAn." });
      }
    }
  );
  router.get(
    "/activity-logs",
    requireAdminAuth,
    requirePermission("activity_logs", "view"),
    async (_req, res) => {
      const db = await getDb();
      res.json({ items: db.activityLogs });
    }
  );
  router.get(
    "/settings",
    requireAdminAuth,
    requirePermission("settings", "view"),
    async (_req, res) => {
      const db = await getDb();
      res.json({ settings: db.settings });
    }
  );
  router.put(
    "/settings",
    requireAdminAuth,
    requirePermission("settings", "edit"),
    async (req, res) => {
      const body = req.body || {};
      if (typeof body.logoUrl === "string" && !isSafeMediaOrLinkUrl(body.logoUrl)) {
        res.status(400).json({ error: "\u0110\u01B0\u1EDDng d\u1EABn logo kh\xF4ng h\u1EE3p l\u1EC7." });
        return;
      }
      const updated = await mutateDb((db) => {
        db.settings = {
          ...db.settings,
          ...body,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        appendActivityLog(db, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "UPDATE_SETTINGS",
          module: "settings",
          detail: "C\u1EADp nh\u1EADt c\xE0i \u0111\u1EB7t c\u1EA5u h\xECnh h\u1EC7 th\u1ED1ng c\u1EEDa h\xE0ng.",
          severity: "warning"
        });
        return db.settings;
      });
      res.json({ settings: updated });
    }
  );
  router.get(
    "/system/backup",
    requireAdminAuth,
    requirePermission("activity_logs", "export"),
    async (req, res) => {
      const db = await getDb();
      const safeSnapshot = {
        ...db,
        employees: db.employees.map(sanitizeEmployee)
      };
      await mutateDb((draft) => {
        appendActivityLog(draft, {
          actorId: req.adminUser.id,
          actorName: req.adminUser.name,
          actorRole: req.adminUser.roleId,
          action: "EXPORT_BACKUP",
          module: "activity_logs",
          detail: "Xu\u1EA5t b\u1EA3n sao l\u01B0u d\u1EEF li\u1EC7u h\u1EC7 th\u1ED1ng (\u0111\xE3 lo\u1EA1i b\u1ECF th\xF4ng tin m\u1EADt kh\u1EA9u).",
          severity: "warning"
        });
      });
      res.json({ exportedAt: (/* @__PURE__ */ new Date()).toISOString(), snapshot: safeSnapshot });
    }
  );
  router.post(
    "/system/restore",
    requireAdminAuth,
    requirePermission("settings", "approve"),
    async (req, res) => {
      if (req.adminUser.roleId !== "super_admin" && req.adminUser.roleId !== "store_owner") {
        res.status(403).json({
          error: "Ch\u1EC9 Super Admin ho\u1EB7c Ch\u1EE7 c\u1EEDa h\xE0ng m\u1EDBi \u0111\u01B0\u1EE3c ph\xE9p kh\xF4i ph\u1EE5c d\u1EEF li\u1EC7u."
        });
        return;
      }
      const snapshot = (req.body || {}).snapshot;
      if (!snapshot || !Array.isArray(snapshot.products) || !Array.isArray(snapshot.orders)) {
        res.status(400).json({ error: "T\u1EC7p sao l\u01B0u kh\xF4ng \u0111\xFAng \u0111\u1ECBnh d\u1EA1ng c\u1EA5u tr\xFAc GPA Admin." });
        return;
      }
      const currentDb = await getDb();
      const merged = {
        ...currentDb,
        products: snapshot.products,
        categories: Array.isArray(snapshot.categories) ? snapshot.categories : currentDb.categories,
        brands: Array.isArray(snapshot.brands) ? snapshot.brands : currentDb.brands,
        orders: snapshot.orders,
        customers: Array.isArray(snapshot.customers) ? snapshot.customers : currentDb.customers,
        suppliers: Array.isArray(snapshot.suppliers) ? snapshot.suppliers : currentDb.suppliers,
        inventorySlips: Array.isArray(snapshot.inventorySlips) ? snapshot.inventorySlips : currentDb.inventorySlips,
        coupons: Array.isArray(snapshot.coupons) ? snapshot.coupons : currentDb.coupons,
        campaigns: Array.isArray(snapshot.campaigns) ? snapshot.campaigns : currentDb.campaigns,
        reviews: Array.isArray(snapshot.reviews) ? snapshot.reviews : currentDb.reviews,
        contentBlocks: Array.isArray(snapshot.contentBlocks) ? snapshot.contentBlocks : currentDb.contentBlocks,
        seoConfig: snapshot.seoConfig ?? currentDb.seoConfig,
        seoRedirects: Array.isArray(snapshot.seoRedirects) ? snapshot.seoRedirects : currentDb.seoRedirects,
        expenses: Array.isArray(snapshot.expenses) ? snapshot.expenses : currentDb.expenses,
        settings: snapshot.settings ?? currentDb.settings
      };
      appendActivityLog(merged, {
        actorId: req.adminUser.id,
        actorName: req.adminUser.name,
        actorRole: req.adminUser.roleId,
        action: "RESTORE_BACKUP",
        module: "activity_logs",
        detail: "Kh\xF4i ph\u1EE5c d\u1EEF li\u1EC7u danh m\u1EE5c/\u0111\u01A1n h\xE0ng/kho t\u1EEB b\u1EA3n sao l\u01B0u JSON.",
        severity: "critical"
      });
      await restoreDbFromBackup(merged);
      res.json({ ok: true });
    }
  );
  return router;
}

// src/data/faqData.ts
var STORE_FAQ_ITEMS = [
  {
    id: "faq-authentic",
    category: "warranty",
    categoryLabel: "Ch\xEDnh h\xE3ng",
    question: "L\xE0m sao ki\u1EC3m tra m\xE1y m\xF3c t\u1EA1i GPA Tools c\xF3 ph\u1EA3i h\xE0ng ch\xEDnh h\xE3ng 100% kh\xF4ng?",
    answer: "M\u1ED7i s\u1EA3n ph\u1EA9m t\u1EEB c\xE1c th\u01B0\u01A1ng hi\u1EC7u Makita, Milwaukee, DeWalt, Bosch, Dekton, Hukan, Jasic, Total \u0111\u1EC1u c\xF3 nguy\xEAn tem ch\u1ED1ng gi\u1EA3 c\u1EE7a h\xE3ng, m\xE3 QR/Serial k\xEDch ho\u1EA1t b\u1EA3o h\xE0nh \u0111i\u1EC7n t\u1EED tr\u1EF1c ti\u1EBFp tr\xEAn h\u1EC7 th\u1ED1ng nh\xE0 s\u1EA3n xu\u1EA5t. GPA Tools cam k\u1EBFt \u0111\u1EC1n b\xF9 200% gi\xE1 tr\u1ECB \u0111\u01A1n h\xE0ng n\u1EBFu ph\xE1t hi\u1EC7n h\xE0ng gi\u1EA3 ho\u1EB7c h\xE0ng d\u1EF1ng k\xE9m ch\u1EA5t l\u01B0\u1EE3ng."
  },
  {
    id: "faq-warranty-15d",
    category: "warranty",
    categoryLabel: "B\u1EA3o h\xE0nh & \u0110\u1ED5i tr\u1EA3",
    question: "Ch\xEDnh s\xE1ch \u0111\u1ED5i m\u1EDBi trong 15 ng\xE0y v\xE0 b\u1EA3o h\xE0nh \u0111i\u1EC7n t\u1EED theo s\u1ED1 \u0111i\u1EC7n tho\u1EA1i ho\u1EA1t \u0111\u1ED9ng ra sao?",
    answer: "N\u1EBFu m\xE1y ph\xE1t sinh l\u1ED7i k\u1EF9 thu\u1EADt t\u1EEB nh\xE0 s\u1EA3n xu\u1EA5t trong 15 ng\xE0y \u0111\u1EA7u, GPA Tools h\u1ED7 tr\u1EE3 \u0111\u1ED5i m\u1EDBi 1-1 t\u1EADn n\u01A1i m\xE0 kh\xF4ng y\xEAu c\u1EA7u gi\u1EEF l\u1EA1i v\u1ECF h\u1ED9p gi\u1EA5y. Sau th\u1EDDi gian \u0111\u1ED5i m\u1EDBi, to\xE0n b\u1ED9 th\xF4ng tin b\u1EA3o h\xE0nh (t\u1EEB 6 \u0111\u1EBFn 36 th\xE1ng t\xF9y h\xE3ng) \u0111\u01B0\u1EE3c l\u01B0u t\u1EF1 \u0111\u1ED9ng theo s\u1ED1 \u0111i\u1EC7n tho\u1EA1i \u0111\u1EB7t h\xE0ng \u0111\u1EC3 b\u1EA1n tra c\u1EE9u b\u1EA5t c\u1EE9 l\xFAc n\xE0o."
  },
  {
    id: "faq-battery-compat",
    category: "technical",
    categoryLabel: "Pin & S\u1EA1c",
    question: "Pin 21V ch\xE2n ph\u1ED5 th\xF4ng M21 (Dekton, Hukan) c\xF3 d\xF9ng chung \u0111\u01B0\u1EE3c v\u1EDBi th\xE2n m\xE1y Makita 18V kh\xF4ng?",
    answer: "C\xE1c d\xF2ng m\xE1y d\xF9ng ch\xE2n pin ph\u1ED5 th\xF4ng M21 (nh\u01B0 Dekton, Hukan v\xE0 m\u1ED9t s\u1ED1 m\u1EABu th\xE2n m\xE1y chu\u1EA9n ch\xE2n Makita 18V LXT) c\xF3 th\u1EC3 l\u1EAFp chung pin v\u1EDBi nhau. Tuy nhi\xEAn, v\u1EDBi c\xE1c m\xE1y t\u1EA3i n\u1EB7ng nh\u01B0 m\xE1y m\xE0i g\xF3c, m\xE1y c\u1EAFt ho\u1EB7c m\xE1y si\u1EBFt bulong l\u1EF1c l\u1EDBn tr\xEAn 500Nm, b\u1EA1n n\xEAn \u01B0u ti\xEAn pin d\xF2ng x\u1EA3 cao (10 cell ho\u1EB7c 15 cell d\xF2ng x\u1EA3 15C\u201320C) \u0111\u1EC3 m\xE1y ch\u1EA1y \u0111\u1EE7 c\xF4ng su\u1EA5t v\xE0 kh\xF4ng b\u1ECB ng\u1EAFt m\u1EA1ch b\u1EA3o v\u1EC7."
  },
  {
    id: "faq-drill-vs-hammer",
    category: "technical",
    categoryLabel: "Ch\u1ECDn m\xE1y \u0111\xFAng vi\u1EC7c",
    question: "N\xEAn ch\u1ECDn m\xE1y khoan \u0111\u1ED9ng l\u1EF1c 2-3 ch\u1EE9c n\u0103ng \u0111\u1EA7u k\u1EB9p 13mm hay m\xE1y khoan b\xEA t\xF4ng chuy\xEAn d\u1EE5ng SDS-Plus?",
    answer: "N\u1EBFu b\u1EA1n ch\u1EE7 y\u1EBFu b\u1EAFt v\xEDt, khoan g\u1ED7, khoan s\u1EAFt v\xE0 th\u1EC9nh tho\u1EA3ng khoan t\u01B0\u1EDDng g\u1EA1ch treo k\u1EC7 b\u1EB1ng m\u0169i 6\u20138mm, m\xE1y khoan pin 18V/21V \u0111\u1EA7u k\u1EB9p 13mm l\xE0 l\u1EF1a ch\u1ECDn g\u1ECDn nh\u1EB9 v\xE0 \u0111a n\u0103ng nh\u1EA5t. N\u1EBFu b\u1EA1n th\u01B0\u1EDDng xuy\xEAn khoan b\xEA t\xF4ng m\xE1c cao, \u0111\u1EE5c r\xE3nh \u0111i\u1EC7n n\u01B0\u1EDBc ho\u1EB7c \u0111i t\u1EAFc k\xEA n\u1EDF s\u1EAFt t\u1EEB phi 10mm tr\u1EDF l\xEAn, h\xE3y ch\u1ECDn m\xE1y khoan b\xFAa 3 ch\u1EE9c n\u0103ng \u0111\u1EA7u g\xE0i SDS-Plus."
  },
  {
    id: "faq-welding-type",
    category: "technical",
    categoryLabel: "M\xE1y h\xE0n",
    question: "Th\u1EE3 m\u1EDBi ho\u1EB7c d\xF9ng gia \u0111\xECnh n\xEAn mua m\xE1y h\xE0n que (MMA) hay m\xE1y h\xE0n MIG kh\xF4ng d\xF9ng kh\xED?",
    answer: "M\xE1y h\xE0n MIG mini kh\xF4ng d\xF9ng kh\xED r\u1EA5t d\u1EC5 thao t\xE1c cho ng\u01B0\u1EDDi m\u1EDBi v\xEC ch\u1EC9 c\u1EA7n b\xF3p c\xF2 l\xE0 ra h\u1ED3 quang \u1ED5n \u0111\u1ECBnh, m\u1ED1i h\xE0n \xEDt x\u1EC9 v\xE0 kh\xF4ng b\u1ECB th\u1EE7ng khi h\xE0n s\u1EAFt h\u1ED9p m\u1ECFng 0.8\u20131.4mm. Trong khi \u0111\xF3, m\xE1y h\xE0n que (MMA) g\u1ECDn nh\u1EB9, chi ph\xED que h\xE0n r\u1EBB v\xE0 ph\xF9 h\u1EE3p h\u01A1n khi ph\u1EA3i leo tr\xE8o ngo\xE0i c\xF4ng tr\xECnh gi\xF3 l\u1EDBn ho\u1EB7c h\xE0n k\u1EBFt c\u1EA5u th\xE9p d\xE0y."
  },
  {
    id: "faq-shipping-inspect",
    category: "shipping",
    categoryLabel: "Giao nh\u1EADn",
    question: "T\xF4i c\xF3 \u0111\u01B0\u1EE3c m\u1EDF h\u1ED9p ki\u1EC3m tra v\xE0 ch\u1EA1y th\u1EED m\xE1y tr\u01B0\u1EDBc khi thanh to\xE1n COD kh\xF4ng?",
    answer: "C\xF3. GPA Tools \xE1p d\u1EE5ng \u0111\u1ED3ng ki\u1EC3m 100% \u0111\u01A1n h\xE0ng tr\xEAn to\xE0n qu\u1ED1c: b\u1EA1n \u0111\u01B0\u1EE3c m\u1EDF ki\u1EC7n h\xE0ng ki\u1EC3m tra \u0111\xFAng model, \u0111\u1EA7y \u0111\u1EE7 ph\u1EE5 ki\u1EC7n, tem ch\xEDnh h\xE3ng v\xE0 l\u1EAFp pin ho\u1EB7c c\u1EAFm \u0111i\u1EC7n ch\u1EA1y th\u1EED kh\xF4ng t\u1EA3i tr\u01B0\u1EDBc khi thanh to\xE1n cho nh\xE2n vi\xEAn giao h\xE0ng. \u0110\u01A1n n\u1ED9i th\xE0nh TP.HCM v\xE0 H\xE0 N\u1ED9i giao h\u1ECFa t\u1ED1c trong 2 gi\u1EDD."
  },
  {
    id: "faq-vat-b2b",
    category: "payment",
    categoryLabel: "H\xF3a \u0111\u01A1n & Doanh nghi\u1EC7p",
    question: "GPA Tools c\xF3 xu\u1EA5t h\xF3a \u0111\u01A1n VAT \u0111i\u1EC7n t\u1EED v\xE0 b\xE1o gi\xE1 chi\u1EBFt kh\u1EA5u cho \u0111\u1ED9i th\u1EE3 / doanh nghi\u1EC7p kh\xF4ng?",
    answer: "GPA Tools xu\u1EA5t h\xF3a \u0111\u01A1n VAT \u0111i\u1EC7n t\u1EED ngay trong ng\xE0y cho m\u1ECDi \u0111\u01A1n h\xE0ng c\xE1 nh\xE2n l\u1EABn doanh nghi\u1EC7p. V\u1EDBi nh\xE0 th\u1EA7u x\xE2y d\u1EF1ng, x\u01B0\u1EDFng c\u01A1 kh\xED ho\u1EB7c \u0111\u1ED9i thi c\xF4ng \u0111\u1EB7t t\u1EEB 5 thi\u1EBFt b\u1ECB tr\u1EDF l\xEAn, b\u1ED9 ph\u1EADn B2B s\u1EBD g\u1EEDi b\xE1o gi\xE1 ri\xEAng k\xE8m ch\xEDnh s\xE1ch chi\u1EBFt kh\u1EA5u v\xE0 h\u1ED7 tr\u1EE3 k\u1EF9 thu\u1EADt \u0111\u1ECBnh k\u1EF3."
  },
  {
    id: "faq-installment",
    category: "payment",
    categoryLabel: "Tr\u1EA3 g\xF3p 0%",
    question: "Mua m\xE1y m\xF3c c\xF4ng tr\xECnh gi\xE1 tr\u1ECB cao c\xF3 h\u1ED7 tr\u1EE3 tr\u1EA3 g\xF3p 0% l\xE3i su\u1EA5t kh\xF4ng?",
    answer: "C\xE1c \u0111\u01A1n h\xE0ng t\u1EEB 2.000.000\u20AB tr\u1EDF l\xEAn \u0111\u1EC1u h\u1ED7 tr\u1EE3 tr\u1EA3 g\xF3p 0% l\xE3i su\u1EA5t qua th\u1EBB t\xEDn d\u1EE5ng (k\u1EF3 h\u1EA1n 3\u201312 th\xE1ng) ho\u1EB7c thanh to\xE1n chia k\u1EF3 qua Kredivo / Fundiin duy\u1EC7t h\u1ED3 s\u01A1 tr\u1EF1c tuy\u1EBFn trong 3 ph\xFAt, kh\xF4ng c\u1EA7n ch\u1EE9ng minh thu nh\u1EADp."
  }
];

// src/utils/seoUrls.ts
function toSeoSlug(value) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
function getProductUrl(product) {
  return `/${toSeoSlug(product.categoryId)}/${toSeoSlug(product.subCategory)}/${toSeoSlug(product.slug)}`;
}
function getCategoryUrl(categoryId, subCategory) {
  const base = `/${toSeoSlug(categoryId)}`;
  if (subCategory && subCategory.trim()) {
    return `${base}/${toSeoSlug(subCategory)}`;
  }
  return base;
}
function getFeaturedCategoryUrl(category) {
  if (category.id === "deal-hoi-hom-nay" || category.id === "combo-gia-tot") {
    return `/${category.id}`;
  }
  if (category.routeSegment) {
    const parent = toSeoSlug(category.categoryId ?? category.id);
    return `/${parent}/${category.routeSegment}`;
  }
  return `/${toSeoSlug(category.id)}`;
}
function getBrandUrl(brand, subCategory) {
  if (!brand || brand === "all") {
    return "/mua-sam-theo-thuong-hieu";
  }
  const base = `/mua-sam-theo-thuong-hieu/${toSeoSlug(brand)}`;
  if (subCategory && subCategory.trim()) {
    return `${base}/${toSeoSlug(subCategory)}`;
  }
  return base;
}
function getArticleUrl(slug) {
  return `/bai-viet/${toSeoSlug(slug)}`;
}

// admin_page/server/storefrontSeo.ts
function escapeHtmlAttr(value) {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function escapeHtmlText(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function toAbsoluteUrl(origin, urlOrPath) {
  const clean = (urlOrPath || "").trim();
  if (!clean) return `${origin}${HERO_BANNER_IMAGE}`;
  if (clean.startsWith("http://") || clean.startsWith("https://")) return clean;
  if (clean.startsWith("data:")) return `${origin}${HERO_BANNER_IMAGE}`;
  return `${origin}${clean.startsWith("/") ? "" : "/"}${clean}`;
}
function formatPriceVndText(price) {
  return `${new Intl.NumberFormat("vi-VN").format(price)}\u0111`;
}
function clampText(text, max) {
  const clean = text.trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max);
  const barIdx = sliced.lastIndexOf(" | ");
  if (barIdx >= Math.floor(max * 0.45)) {
    return sliced.slice(0, barIdx).replace(/[\s|—,-]+$/, "");
  }
  const lastSep = Math.max(sliced.lastIndexOf(" \u2014 "), sliced.lastIndexOf(" "));
  return (lastSep > Math.floor(max * 0.55) ? sliced.slice(0, lastSep) : sliced).replace(/[\s|—,-]+$/, "");
}
function stripSeoFields(seo) {
  if (!seo) return {};
  return {
    seoTitle: seo.seoTitle || void 0,
    metaDescription: seo.metaDescription || void 0,
    focusKeywords: Array.isArray(seo.focusKeywords) ? seo.focusKeywords.slice(0, 8) : void 0,
    canonicalUrl: seo.canonicalUrl || void 0,
    metaRobots: seo.metaRobots || void 0,
    ogTitle: seo.ogTitle || void 0,
    ogDescription: seo.ogDescription || void 0,
    ogImage: seo.ogImage || void 0,
    imageAlt: seo.imageAlt || void 0
  };
}
function buildPublicSeoPayload(db) {
  const productsBySlug = {};
  for (const p of db.products) {
    if (p.isPublished) {
      productsBySlug[toSeoSlug(p.slug)] = stripSeoFields(p.seo);
    }
  }
  const categoriesBySlug = {};
  for (const c of db.categories) {
    if (c.isVisible) {
      categoriesBySlug[toSeoSlug(c.slug)] = stripSeoFields(c.seo);
    }
  }
  const brandsBySlug = {};
  for (const b of db.brands) {
    brandsBySlug[toSeoSlug(b.slug)] = stripSeoFields(b.seo);
  }
  const articlesBySlug = {};
  for (const a of db.articles) {
    if (a.isPublished) {
      const seo = a.seo ?? buildArticleFallbackSeo(a);
      articlesBySlug[toSeoSlug(a.slug)] = stripSeoFields(seo);
    }
  }
  return {
    siteName: db.seoConfig.siteName,
    siteUrl: db.seoConfig.siteUrl || "https://gpa-tools-ecommerce.vercel.app",
    titleTemplate: db.seoConfig.titleTemplate,
    defaultDescription: db.seoConfig.defaultDescription,
    defaultOgImage: db.seoConfig.defaultOgImage || HERO_BANNER_IMAGE,
    twitterHandle: db.seoConfig.twitterHandle || "@gpatools_vn",
    googleSiteVerification: db.seoConfig.googleSiteVerification || "",
    organizationSchema: db.seoConfig.organizationSchema,
    savedKeywords: Array.isArray(db.seoConfig.savedKeywords) ? db.seoConfig.savedKeywords : [],
    productsBySlug,
    categoriesBySlug,
    brandsBySlug,
    articlesBySlug
  };
}
function resolveRequestOrigin(req, db) {
  const rawProto = String(req.get("x-forwarded-proto") || req.protocol || "https").split(",")[0].trim();
  const rawHost = String(req.get("x-forwarded-host") || req.get("host") || "").split(",")[0].trim();
  if (rawHost) {
    return `${rawProto}://${rawHost}`.replace(/\/+$/, "");
  }
  return (db.seoConfig.siteUrl || "https://gpa-tools-ecommerce.vercel.app").replace(/\/+$/, "");
}
function normalizeRoutePath(rawPath) {
  const withoutQuery = rawPath.split("?")[0].split("#")[0] || "/";
  if (withoutQuery.length > 1) {
    return withoutQuery.replace(/\/+$/, "");
  }
  return "/";
}
function findMatchingRedirect(pathname, db) {
  const clean = normalizeRoutePath(pathname);
  for (const rule of db.seoRedirects || []) {
    if (!rule.isActive) continue;
    const ruleFrom = normalizeRoutePath(rule.fromPath);
    const ruleTo = rule.toPath.trim();
    if (ruleFrom === clean && ruleTo && normalizeRoutePath(ruleTo) !== clean) {
      return {
        toPath: ruleTo,
        statusCode: rule.statusCode === 302 ? 302 : 301
      };
    }
  }
  return null;
}
function buildNoscriptCatalogHtml(heading, summary) {
  const categoryLinks = STORE_CATEGORIES.filter((c) => c.id !== "mua-sam-theo-thuong-hieu").map((c) => `<li><a href="${escapeHtmlAttr(getCategoryUrl(c.id))}">${escapeHtmlText(c.name)}</a></li>`).join("");
  const featuredLinks = FEATURED_CATEGORIES_16.map(
    (fc) => `<li><a href="${escapeHtmlAttr(getFeaturedCategoryUrl(fc))}">${escapeHtmlText(fc.name)}</a></li>`
  ).join("");
  const brandLinks = FEATURED_8_BRANDS.map(
    (b) => `<li><a href="${escapeHtmlAttr(getBrandUrl(b))}">${escapeHtmlText(b)} ch\xEDnh h\xE3ng</a></li>`
  ).join("");
  const productLinks = STORE_PRODUCTS.slice(0, 24).map(
    (p) => `<li><a href="${escapeHtmlAttr(getProductUrl(p))}">${escapeHtmlText(p.name)} \u2014 ${escapeHtmlText(formatPriceVndText(p.price))}</a></li>`
  ).join("");
  const articleLinks = [...KNOWLEDGE_GUIDES, ...FEATURED_NEWS].map(
    (a) => `<li><a href="${escapeHtmlAttr(getArticleUrl(toSeoSlug(a.title)))}">${escapeHtmlText(a.title)}</a></li>`
  ).join("");
  return `<noscript id="gpa-seo-noscript"><main><h1>${escapeHtmlText(heading)}</h1><p>${escapeHtmlText(summary)}</p><section><h2>Danh m\u1EE5c s\u1EA3n ph\u1EA9m ch\xEDnh</h2><ul>${categoryLinks}</ul></section><section><h2>Nh\xF3m thi\u1EBFt b\u1ECB n\u1ED5i b\u1EADt</h2><ul><li><a href="/deal-hoi-hom-nay">Deal h\u1EDDi m\u1ED7i ng\xE0y</a></li><li><a href="/combo-gia-tot">Combo gi\xE1 t\u1ED1t</a></li>${featuredLinks}</ul></section><section><h2>Th\u01B0\u01A1ng hi\u1EC7u \u1EE7y quy\u1EC1n</h2><ul><li><a href="/mua-sam-theo-thuong-hieu">T\u1EA5t c\u1EA3 th\u01B0\u01A1ng hi\u1EC7u</a></li>${brandLinks}</ul></section><section><h2>S\u1EA3n ph\u1EA9m ti\xEAu bi\u1EC3u</h2><ul>${productLinks}</ul></section><section><h2>Ki\u1EBFn th\u1EE9c & Tin t\u1EE9c k\u1EF9 thu\u1EADt</h2><ul>${articleLinks}</ul></section></main></noscript>`;
}
function buildOrganizationObject(origin, db) {
  const org = db.seoConfig.organizationSchema;
  return {
    "@type": ["HardwareStore", "Organization"],
    "@id": `${origin}/#organization`,
    name: db.seoConfig.siteName || "GPA Tools (Gia Ph\xFAc \xC2n)",
    legalName: org?.legalName || db.seoConfig.siteName || "C\xF4ng Ty TNHH Thi\u1EBFt B\u1ECB K\u1EF9 Thu\u1EADt Gia Ph\xFAc \xC2n",
    url: `${origin}/`,
    logo: toAbsoluteUrl(origin, db.seoConfig.defaultOgImage),
    image: toAbsoluteUrl(origin, db.seoConfig.defaultOgImage),
    telephone: org?.hotline || "1800-6868",
    priceRange: org?.priceRange || "250.000\u20AB - 25.000.000\u20AB",
    address: [
      {
        "@type": "PostalAddress",
        streetAddress: "268 L\xFD Th\u01B0\u1EDDng Ki\u1EC7t, Ph\u01B0\u1EDDng 14, Qu\u1EADn 10",
        addressLocality: "TP. H\u1ED3 Ch\xED Minh",
        addressCountry: "VN"
      },
      {
        "@type": "PostalAddress",
        streetAddress: "118 Tr\u01B0\u1EDDng Chinh, Ph\u01B0\u01A1ng Mai, Qu\u1EADn \u0110\u1ED1ng \u0110a",
        addressLocality: "H\xE0 N\u1ED9i",
        addressCountry: "VN"
      }
    ],
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        opens: "07:30",
        closes: "21:00"
      }
    ]
  };
}
function buildProductOfferSchema(origin, price, inStock, url) {
  const validUntil = new Date(Date.now() + 365 * 864e5).toISOString().slice(0, 10);
  return {
    "@type": "Offer",
    url,
    priceCurrency: "VND",
    price: Math.round(price),
    priceValidUntil: validUntil,
    itemCondition: "https://schema.org/NewCondition",
    availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    seller: { "@id": `${origin}/#organization` },
    shippingDetails: {
      "@type": "OfferShippingDetails",
      shippingRate: {
        "@type": "MonetaryAmount",
        value: price >= 15e5 ? 0 : 35e3,
        currency: "VND"
      },
      shippingDestination: {
        "@type": "DefinedRegion",
        addressCountry: "VN"
      },
      deliveryTime: {
        "@type": "ShippingDeliveryTime",
        handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
        transitTime: { "@type": "QuantitativeValue", minValue: 1, maxValue: 3, unitCode: "DAY" }
      }
    },
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      applicableCountry: "VN",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 15,
      returnMethod: "https://schema.org/ReturnByMail",
      returnFees: "https://schema.org/FreeReturn"
    }
  };
}
function buildItemListSchema(origin, listName, products) {
  return {
    "@type": "ItemList",
    name: listName,
    numberOfItems: products.length,
    itemListElement: products.slice(0, 12).map((p, index) => {
      const url = `${origin}${getProductUrl(p)}`;
      return {
        "@type": "ListItem",
        position: index + 1,
        url,
        item: {
          "@type": "Product",
          name: p.name,
          image: toAbsoluteUrl(origin, p.imageUrl),
          sku: p.sku,
          brand: { "@type": "Brand", name: p.brand },
          offers: buildProductOfferSchema(origin, p.price, p.inStock, url),
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: Number(p.rating.toFixed(1)),
            reviewCount: Math.max(1, p.reviewCount),
            bestRating: 5,
            worstRating: 1
          }
        }
      };
    })
  };
}
function resolveRouteSeoMeta(pathname, queryQ, origin, db) {
  const cleanPath = normalizeRoutePath(pathname);
  const segments = cleanPath.split("/").filter(Boolean);
  const firstSegment = segments[0] || "";
  const twitterHandle = db.seoConfig.twitterHandle || "@gpatools_vn";
  const googleSiteVerification = db.seoConfig.googleSiteVerification || "";
  const defaultOgImg = toAbsoluteUrl(origin, db.seoConfig.defaultOgImage || HERO_BANNER_IMAGE);
  const organizationNode = buildOrganizationObject(origin, db);
  if (firstSegment === "admin") {
    return {
      title: "Qu\u1EA3n tr\u1ECB h\u1EC7 th\u1ED1ng | GPA Tools",
      description: "C\u1ED5ng qu\u1EA3n tr\u1ECB n\u1ED9i b\u1ED9 GPA Tools.",
      keywords: "",
      robots: "noindex,nofollow",
      canonicalUrl: `${origin}/admin`,
      ogType: "website",
      ogTitle: "GPA Tools Admin",
      ogDescription: "C\u1ED5ng qu\u1EA3n tr\u1ECB n\u1ED9i b\u1ED9 GPA Tools.",
      ogImage: defaultOgImg,
      twitterHandle,
      googleSiteVerification,
      jsonLd: { "@context": "https://schema.org", "@type": "WebPage", name: "GPA Tools Admin" },
      noscriptHtml: ""
    };
  }
  const lastSegment = segments[segments.length - 1] || "";
  if (firstSegment && firstSegment !== "mua-sam-theo-thuong-hieu" && firstSegment !== "bai-viet") {
    const storeProduct = STORE_PRODUCTS.find((p) => toSeoSlug(p.slug) === toSeoSlug(lastSegment));
    const dbProduct = db.products.find(
      (p) => p.isPublished && toSeoSlug(p.slug) === toSeoSlug(lastSegment)
    );
    const product = storeProduct;
    if (product || dbProduct) {
      const name = dbProduct?.name || product.name;
      const brand = dbProduct?.brand || product.brand;
      const sku = dbProduct?.sku || product.sku;
      const price = dbProduct?.price ?? product.price;
      const warranty = dbProduct?.warrantyMonths ?? product.warrantyMonths;
      const rating = dbProduct?.rating ?? product?.rating ?? 4.9;
      const reviewCount = Math.max(1, dbProduct?.reviewCount ?? product?.reviewCount ?? 18);
      const inStock = dbProduct ? dbProduct.stockQuantity > 0 : product.inStock;
      const categoryId = dbProduct?.categoryId || product.categoryId;
      const subCategory = dbProduct?.subCategory || product.subCategory;
      const slug = dbProduct?.slug || product.slug;
      const canonicalPath = getProductUrl({ categoryId, subCategory, slug });
      const canonicalUrl = `${origin}${canonicalPath}`;
      const imageUrl = toAbsoluteUrl(origin, dbProduct?.imageUrl || product?.imageUrl);
      const adminSeo = dbProduct?.seo;
      const categoryNode = STORE_CATEGORIES.find((c) => c.id === categoryId);
      const title = adminSeo?.seoTitle?.trim() || `${name} Ch\xEDnh H\xE3ng | Gi\xE1 ${formatPriceVndText(price)} \u2014 GPA Tools`;
      const description = adminSeo?.metaDescription?.trim() || `Mua ${name} (${sku}) th\u01B0\u01A1ng hi\u1EC7u ${brand} ch\xEDnh h\xE3ng t\u1EA1i GPA Tools ch\u1EC9 ${formatPriceVndText(price)}. B\u1EA3o h\xE0nh ${warranty} th\xE1ng, \u0111\u1ED5i m\u1EDBi 15 ng\xE0y, giao nhanh 2h, \u0111\u1ED3ng ki\u1EC3m COD.`;
      const keywords = (adminSeo?.focusKeywords?.length ? adminSeo.focusKeywords : [name, `${brand} ch\xEDnh h\xE3ng`, subCategory, sku, "GPA Tools"]).join(", ");
      const productSchema = {
        "@type": "Product",
        "@id": `${canonicalUrl}#product`,
        name,
        image: [imageUrl],
        description,
        sku,
        mpn: sku,
        brand: { "@type": "Brand", name: brand },
        category: categoryNode ? `${categoryNode.name} > ${subCategory}` : subCategory,
        offers: buildProductOfferSchema(origin, price, inStock, canonicalUrl),
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: Number(rating.toFixed(1)),
          reviewCount,
          bestRating: 5,
          worstRating: 1
        }
      };
      const breadcrumbSchema = {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Trang ch\u1EE7", item: `${origin}/` },
          ...categoryNode ? [
            {
              "@type": "ListItem",
              position: 2,
              name: categoryNode.name,
              item: `${origin}${getCategoryUrl(categoryNode.id)}`
            },
            {
              "@type": "ListItem",
              position: 3,
              name: subCategory,
              item: `${origin}${getCategoryUrl(categoryNode.id, subCategory)}`
            },
            { "@type": "ListItem", position: 4, name, item: canonicalUrl }
          ] : [{ "@type": "ListItem", position: 2, name, item: canonicalUrl }]
        ]
      };
      const clampedTitle = clampText(title, 72);
      const clampedDescription = clampText(description, 165);
      return {
        title: clampedTitle,
        description: clampedDescription,
        keywords,
        robots: adminSeo?.metaRobots || "index,follow,max-image-preview:large",
        canonicalUrl,
        ogType: "product",
        ogTitle: adminSeo?.ogTitle?.trim() || clampedTitle,
        ogDescription: adminSeo?.ogDescription?.trim() || clampedDescription,
        ogImage: adminSeo?.ogImage ? toAbsoluteUrl(origin, adminSeo.ogImage) : imageUrl,
        twitterHandle,
        googleSiteVerification,
        productMeta: {
          priceAmount: Math.round(price),
          availability: inStock ? "in stock" : "out of stock",
          brand
        },
        jsonLd: {
          "@context": "https://schema.org",
          "@graph": [organizationNode, productSchema, breadcrumbSchema]
        },
        noscriptHtml: buildNoscriptCatalogHtml(name, description)
      };
    }
  }
  if (firstSegment === "mua-sam-theo-thuong-hieu") {
    if (segments.length === 1) {
      const canonicalUrl = `${origin}/mua-sam-theo-thuong-hieu`;
      const title = "Mua S\u1EAFm Theo Th\u01B0\u01A1ng Hi\u1EC7u Ch\xEDnh H\xE3ng | Makita, Bosch, Milwaukee, DeWalt \u2014 GPA Tools";
      const description = "\u0110\u1EA1i l\xFD \u1EE7y quy\u1EC1n ch\xEDnh h\xE3ng Makita, Milwaukee, DeWalt, Bosch, Dekton, Hukan, Total, DCK, Jasic t\u1EA1i GPA Tools. B\u1EA3o h\xE0nh \u0111i\u1EC7n t\u1EED to\xE0n qu\u1ED1c, giao h\u1ECFa t\u1ED1c 2 gi\u1EDD.";
      return {
        title,
        description,
        keywords: FEATURED_8_BRANDS.map((b) => `${b} ch\xEDnh h\xE3ng`).join(", "),
        robots: "index,follow,max-image-preview:large",
        canonicalUrl,
        ogType: "website",
        ogTitle: title,
        ogDescription: description,
        ogImage: defaultOgImg,
        twitterHandle,
        googleSiteVerification,
        jsonLd: {
          "@context": "https://schema.org",
          "@graph": [
            organizationNode,
            {
              "@type": "CollectionPage",
              name: "Th\u01B0\u01A1ng hi\u1EC7u d\u1EE5ng c\u1EE5 ch\xEDnh h\xE3ng t\u1EA1i GPA Tools",
              url: canonicalUrl,
              description
            },
            buildItemListSchema(origin, "Thi\u1EBFt b\u1ECB ch\xEDnh h\xE3ng \u0111a th\u01B0\u01A1ng hi\u1EC7u", STORE_PRODUCTS.slice(0, 12)),
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Trang ch\u1EE7", item: `${origin}/` },
                { "@type": "ListItem", position: 2, name: "Mua s\u1EAFm theo th\u01B0\u01A1ng hi\u1EC7u", item: canonicalUrl }
              ]
            }
          ]
        },
        noscriptHtml: buildNoscriptCatalogHtml("Th\u01B0\u01A1ng hi\u1EC7u d\u1EE5ng c\u1EE5 ch\xEDnh h\xE3ng GPA Tools", description)
      };
    }
    const brandSlug = toSeoSlug(segments[1]);
    const matchedBrand = STORE_PRODUCTS.find((p) => toSeoSlug(p.brand) === brandSlug)?.brand || db.brands.find((b) => toSeoSlug(b.slug) === brandSlug)?.name;
    if (matchedBrand) {
      const dbBrand = db.brands.find((b) => toSeoSlug(b.slug) === brandSlug);
      const brandProducts = STORE_PRODUCTS.filter((p) => toSeoSlug(p.brand) === brandSlug);
      const canonicalUrl = `${origin}${getBrandUrl(matchedBrand)}`;
      const adminSeo = dbBrand?.seo;
      const title = adminSeo?.seoTitle?.trim() || `D\u1EE5ng C\u1EE5 ${matchedBrand} Ch\xEDnh H\xE3ng Gi\xE1 T\u1ED1t (${brandProducts.length}+ M\u1EABu) | GPA Tools`;
      const description = adminSeo?.metaDescription?.trim() || `Mua m\xE1y khoan, m\xE1y m\xE0i, thi\u1EBFt b\u1ECB ${matchedBrand} ch\xEDnh h\xE3ng 100% t\u1EA1i GPA Tools. Tem ch\u1ED1ng gi\u1EA3, b\u1EA3o h\xE0nh \u0111i\u1EC7n t\u1EED ch\xEDnh h\xE3ng, \u0111\u1ED5i m\u1EDBi 15 ng\xE0y, giao nhanh 2h.`;
      return {
        title,
        description: description.slice(0, 165),
        keywords: (adminSeo?.focusKeywords?.length ? adminSeo.focusKeywords : [`${matchedBrand} ch\xEDnh h\xE3ng`, `m\xE1y khoan ${matchedBrand}`, `gi\xE1 m\xE1y ${matchedBrand}`, "GPA Tools"]).join(", "),
        robots: adminSeo?.metaRobots || "index,follow,max-image-preview:large",
        canonicalUrl,
        ogType: "website",
        ogTitle: adminSeo?.ogTitle?.trim() || title,
        ogDescription: adminSeo?.ogDescription?.trim() || description,
        ogImage: adminSeo?.ogImage ? toAbsoluteUrl(origin, adminSeo.ogImage) : defaultOgImg,
        twitterHandle,
        googleSiteVerification,
        jsonLd: {
          "@context": "https://schema.org",
          "@graph": [
            organizationNode,
            {
              "@type": "CollectionPage",
              name: `S\u1EA3n ph\u1EA9m ch\xEDnh h\xE3ng ${matchedBrand}`,
              url: canonicalUrl,
              description
            },
            buildItemListSchema(origin, `S\u1EA3n ph\u1EA9m ${matchedBrand}`, brandProducts),
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Trang ch\u1EE7", item: `${origin}/` },
                {
                  "@type": "ListItem",
                  position: 2,
                  name: "Mua s\u1EAFm theo th\u01B0\u01A1ng hi\u1EC7u",
                  item: `${origin}/mua-sam-theo-thuong-hieu`
                },
                { "@type": "ListItem", position: 3, name: matchedBrand, item: canonicalUrl }
              ]
            }
          ]
        },
        noscriptHtml: buildNoscriptCatalogHtml(`S\u1EA3n ph\u1EA9m ch\xEDnh h\xE3ng ${matchedBrand}`, description)
      };
    }
  }
  if (firstSegment === "bai-viet" && segments[1]) {
    const slug = toSeoSlug(segments[1]);
    const dbArticle = db.articles.find((a) => a.isPublished && toSeoSlug(a.slug) === slug);
    const guideFallback = KNOWLEDGE_GUIDES.find((g) => toSeoSlug(g.title) === slug);
    const newsFallback = FEATURED_NEWS.find((n) => toSeoSlug(n.title) === slug);
    const articleTitle = dbArticle?.title || guideFallback?.title || newsFallback?.title;
    if (articleTitle) {
      const canonicalUrl = `${origin}${getArticleUrl(slug)}`;
      const summary = dbArticle?.summary || guideFallback?.summary || newsFallback?.summary || articleTitle;
      const imageUrl = toAbsoluteUrl(
        origin,
        dbArticle?.thumbnailUrl || newsFallback?.imageUrl || defaultOgImg
      );
      const publishedAt = dbArticle?.publishedAt || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      const title = articleTitle.length > 48 ? clampText(`${articleTitle} | GPA Tools`, 68) : `${articleTitle} | C\u1EA9m Nang K\u1EF9 Thu\u1EADt GPA Tools`;
      return {
        title,
        description: clampText(summary, 165),
        keywords: `${dbArticle?.tag || guideFallback?.tag || newsFallback?.category || "k\u1EF9 thu\u1EADt"}, GPA Tools`,
        robots: "index,follow,max-image-preview:large",
        canonicalUrl,
        ogType: "article",
        ogTitle: articleTitle,
        ogDescription: clampText(summary, 165),
        ogImage: imageUrl,
        twitterHandle,
        googleSiteVerification,
        jsonLd: {
          "@context": "https://schema.org",
          "@graph": [
            organizationNode,
            {
              "@type": "Article",
              headline: articleTitle,
              description: summary,
              image: [imageUrl],
              datePublished: publishedAt,
              dateModified: (dbArticle?.updatedAt || publishedAt).slice(0, 10),
              author: {
                "@type": "Organization",
                name: dbArticle?.authorName || "\u0110\u1ED9i ng\u0169 k\u1EF9 thu\u1EADt GPA Tools"
              },
              publisher: { "@id": `${origin}/#organization` },
              mainEntityOfPage: canonicalUrl
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Trang ch\u1EE7", item: `${origin}/` },
                { "@type": "ListItem", position: 2, name: articleTitle, item: canonicalUrl }
              ]
            }
          ]
        },
        noscriptHtml: buildNoscriptCatalogHtml(articleTitle, summary)
      };
    }
  }
  if (firstSegment) {
    const featuredItem = (firstSegment === "deal-hoi-hom-nay" ? {
      id: "deal-hoi-hom-nay",
      name: "Deal H\u1EDDi M\u1ED7i Ng\xE0y \u2014 M\xE1y Khoan, M\xE1y H\xE0n Gi\u1EA3m S\u1ED1c",
      tagline: "T\u1ED5ng h\u1EE3p thi\u1EBFt b\u1ECB c\u01A1 kh\xED, m\xE1y khoan pin, m\xE1y r\u1EEDa xe gi\u1EA3m gi\xE1 t\u1ED1t nh\u1EA5t h\xF4m nay t\u1EA1i GPA Tools."
    } : firstSegment === "combo-gia-tot" ? {
      id: "combo-gia-tot",
      name: "Combo Gi\xE1 T\u1ED1t \u2014 B\u1ED9 M\xE1y Pin & Ph\u1EE5 Ki\u1EC7n Ti\u1EBFt Ki\u1EC7m 20%",
      tagline: "Combo 2 m\xE1y, vali k\xE8m pin s\u1EA1c dung l\u01B0\u1EE3ng cao ch\xEDnh h\xE3ng gi\xE1 \u01B0u \u0111\xE3i t\u1EA1i GPA Tools."
    } : null) || (segments.length === 2 ? FEATURED_CATEGORIES_16.find(
      (item) => toSeoSlug(item.categoryId ?? item.id) === firstSegment && toSeoSlug(item.routeSegment ?? item.id) === toSeoSlug(segments[1])
    ) : void 0) || FEATURED_CATEGORIES_16.find((item) => item.id === firstSegment);
    const storeCat = STORE_CATEGORIES.find((c) => c.id === firstSegment);
    if (featuredItem || storeCat) {
      const catId = (featuredItem && "categoryId" in featuredItem ? featuredItem.categoryId : void 0) || storeCat?.id || firstSegment;
      const dbCat = db.categories.find((c) => toSeoSlug(c.slug) === toSeoSlug(catId));
      const subCat = storeCat && segments[1] && !featuredItem ? STORE_PRODUCTS.find(
        (p) => p.categoryId === storeCat.id && toSeoSlug(p.subCategory) === toSeoSlug(segments[1])
      )?.subCategory : void 0;
      const matchingProducts = STORE_PRODUCTS.filter((p) => {
        if (firstSegment === "deal-hoi-hom-nay") {
          return Boolean(p.isDailyDeal || p.originalPrice && p.originalPrice > p.price);
        }
        if (firstSegment === "combo-gia-tot") {
          return Boolean(p.isCombo);
        }
        if (featuredItem && "id" in featuredItem && featuredItem.id !== storeCat?.id) {
          return p.featuredGroup === featuredItem.id || p.categoryId === catId;
        }
        if (subCat) {
          return p.categoryId === storeCat?.id && p.subCategory === subCat;
        }
        return p.categoryId === catId;
      });
      const minPrice = matchingProducts.length > 0 ? Math.min(...matchingProducts.map((p) => p.price)) : 45e4;
      const displayName = subCat ? `${subCat} \u2014 ${storeCat?.name || ""}` : featuredItem?.name || storeCat.name;
      const tagline = featuredItem?.tagline || storeCat?.description || dbCat?.description || displayName;
      const canonicalUrl = `${origin}${cleanPath}`;
      const adminSeo = !featuredItem && !subCat ? dbCat?.seo : void 0;
      const title = adminSeo?.seoTitle?.trim() || `${displayName} Ch\xEDnh H\xE3ng | Gi\xE1 T\u1EEB ${formatPriceVndText(minPrice)} \u2014 GPA Tools`;
      const description = adminSeo?.metaDescription?.trim() || `${displayName} ch\xEDnh h\xE3ng t\u1EA1i GPA Tools: ${tagline} \u0110a d\u1EA1ng th\u01B0\u01A1ng hi\u1EC7u Makita, Milwaukee, Bosch, Dekton. Giao nhanh 2h, \u0111\u1ED5i m\u1EDBi 15 ng\xE0y.`;
      const catImage = toAbsoluteUrl(
        origin,
        adminSeo?.ogImage || matchingProducts[0]?.imageUrl || dbCat?.imageUrl || defaultOgImg
      );
      const breadcrumbItems = [
        { "@type": "ListItem", position: 1, name: "Trang ch\u1EE7", item: `${origin}/` }
      ];
      if (storeCat && (featuredItem || subCat)) {
        breadcrumbItems.push({
          "@type": "ListItem",
          position: 2,
          name: storeCat.name,
          item: `${origin}${getCategoryUrl(storeCat.id)}`
        });
        breadcrumbItems.push({
          "@type": "ListItem",
          position: 3,
          name: subCat || featuredItem.name,
          item: canonicalUrl
        });
      } else {
        breadcrumbItems.push({
          "@type": "ListItem",
          position: 2,
          name: displayName,
          item: canonicalUrl
        });
      }
      const clampedCatTitle = clampText(title, 72);
      const clampedCatDesc = clampText(description, 165);
      return {
        title: clampedCatTitle,
        description: clampedCatDesc,
        keywords: (adminSeo?.focusKeywords?.length ? adminSeo.focusKeywords : [displayName, `${displayName} ch\xEDnh h\xE3ng`, `mua ${displayName}`, "GPA Tools"]).join(", "),
        robots: adminSeo?.metaRobots || "index,follow,max-image-preview:large",
        canonicalUrl,
        ogType: "website",
        ogTitle: adminSeo?.ogTitle?.trim() || title,
        ogDescription: adminSeo?.ogDescription?.trim() || description,
        ogImage: catImage,
        twitterHandle,
        googleSiteVerification,
        jsonLd: {
          "@context": "https://schema.org",
          "@graph": [
            organizationNode,
            {
              "@type": "CollectionPage",
              name: displayName,
              url: canonicalUrl,
              description
            },
            buildItemListSchema(origin, displayName, matchingProducts),
            {
              "@type": "BreadcrumbList",
              itemListElement: breadcrumbItems
            }
          ]
        },
        noscriptHtml: buildNoscriptCatalogHtml(displayName, description)
      };
    }
  }
  const cleanSearch = queryQ.trim();
  const isSearchQuery = cleanSearch.length > 0;
  const homeTitle = isSearchQuery ? `T\xECm ki\u1EBFm "${cleanSearch}" \u2014 C\xF4ng C\u1EE5 & Thi\u1EBFt B\u1ECB Ch\xEDnh H\xE3ng | GPA Tools` : "GPA Tools \u2014 M\xE1y Khoan Pin, M\xE1y H\xE0n, D\u1EE5ng C\u1EE5 K\u1EF9 Thu\u1EADt Ch\xEDnh H\xE3ng";
  const homeDesc = isSearchQuery ? `K\u1EBFt qu\u1EA3 t\xECm ki\u1EBFm "${cleanSearch}" t\u1EA1i GPA Tools. H\xE0ng ch\xEDnh h\xE3ng Makita, Milwaukee, Bosch, DeWalt, Dekton. Giao nhanh 2h, \u0111\u1ED3ng ki\u1EC3m COD.` : db.seoConfig.defaultDescription || "GPA (Gia Ph\xFAc \xC2n) Tools ph\xE2n ph\u1ED1i ch\xEDnh h\xE3ng m\xE1y khoan pin, m\xE1y m\xE0i, m\xE1y h\xE0n, laser, m\xE1y r\u1EEDa xe & \u0111\u1ED3 ngh\u1EC1 Makita, Milwaukee, Bosch, DeWalt. Giao 2h, \u0111\u1ED5i m\u1EDBi 15 ng\xE0y.";
  const homeKeywords = [
    ...db.seoConfig.savedKeywords || [],
    "GPA Tools",
    "Gia Ph\xFAc \xC2n Tools",
    "m\xE1y khoan pin",
    "m\xE1y h\xE0n inverter",
    "d\u1EE5ng c\u1EE5 c\u1EA7m tay ch\xEDnh h\xE3ng"
  ].join(", ");
  const websiteSchema = {
    "@type": "WebSite",
    "@id": `${origin}/#website`,
    url: `${origin}/`,
    name: db.seoConfig.siteName || "GPA Tools (Gia Ph\xFAc \xC2n)",
    publisher: { "@id": `${origin}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${origin}/?q={search_term_string}`
      },
      "query-input": "required name=search_term_string"
    }
  };
  const faqSchema = {
    "@type": "FAQPage",
    mainEntity: STORE_FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer
      }
    }))
  };
  return {
    title: homeTitle,
    description: clampText(homeDesc, 165),
    keywords: homeKeywords,
    robots: isSearchQuery ? "noindex,follow" : "index,follow,max-image-preview:large",
    canonicalUrl: `${origin}/`,
    ogType: "website",
    ogTitle: homeTitle,
    ogDescription: clampText(homeDesc, 165),
    ogImage: defaultOgImg,
    twitterHandle,
    googleSiteVerification,
    jsonLd: {
      "@context": "https://schema.org",
      "@graph": [
        organizationNode,
        websiteSchema,
        buildItemListSchema(origin, "S\u1EA3n ph\u1EA9m c\xF4ng c\u1EE5 & thi\u1EBFt b\u1ECB n\u1ED5i b\u1EADt GPA Tools", STORE_PRODUCTS.slice(0, 12)),
        faqSchema
      ]
    },
    noscriptHtml: buildNoscriptCatalogHtml(
      "GPA Tools (Gia Ph\xFAc \xC2n) \u2014 C\xF4ng C\u1EE5 & Thi\u1EBFt B\u1ECB K\u1EF9 Thu\u1EADt Ch\xEDnh H\xE3ng",
      homeDesc
    )
  };
}
function injectStorefrontSeoHtml(rawHtml, req, db) {
  const origin = resolveRequestOrigin(req, db);
  const queryQ = typeof req.query.q === "string" ? req.query.q : "";
  const seo = resolveRouteSeoMeta(req.path || "/", queryQ, origin, db);
  const safeJsonLd = JSON.stringify(seo.jsonLd).replace(/</g, "\\u003c");
  const productMetaTags = seo.productMeta ? `
    <meta property="product:price:amount" content="${seo.productMeta.priceAmount}" />
    <meta property="product:price:currency" content="VND" />
    <meta property="product:availability" content="${seo.productMeta.availability}" />
    <meta property="product:brand" content="${escapeHtmlAttr(seo.productMeta.brand)}" />` : "";
  const verificationTag = seo.googleSiteVerification ? `
    <meta name="google-site-verification" content="${escapeHtmlAttr(seo.googleSiteVerification)}" />` : "";
  const seoHeadBlock = `
    <title>${escapeHtmlText(seo.title)}</title>
    <meta name="description" content="${escapeHtmlAttr(seo.description)}" />
    <meta name="keywords" content="${escapeHtmlAttr(seo.keywords)}" />
    <meta name="robots" content="${escapeHtmlAttr(seo.robots)}" />
    <link rel="canonical" href="${escapeHtmlAttr(seo.canonicalUrl)}" />
    <meta property="og:site_name" content="${escapeHtmlAttr(db.seoConfig.siteName || "GPA Tools")}" />
    <meta property="og:locale" content="vi_VN" />
    <meta property="og:type" content="${seo.ogType}" />
    <meta property="og:url" content="${escapeHtmlAttr(seo.canonicalUrl)}" />
    <meta property="og:title" content="${escapeHtmlAttr(seo.ogTitle)}" />
    <meta property="og:description" content="${escapeHtmlAttr(seo.ogDescription)}" />
    <meta property="og:image" content="${escapeHtmlAttr(seo.ogImage)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="${escapeHtmlAttr(seo.twitterHandle)}" />
    <meta name="twitter:title" content="${escapeHtmlAttr(seo.ogTitle)}" />
    <meta name="twitter:description" content="${escapeHtmlAttr(seo.ogDescription)}" />
    <meta name="twitter:image" content="${escapeHtmlAttr(seo.ogImage)}" />${productMetaTags}${verificationTag}
    <script id="gpa-structured-data" type="application/ld+json">${safeJsonLd}</script>`;
  let html = rawHtml.replace(/<title>[\s\S]*?<\/title>/gi, "").replace(/<meta\s+name="(?:description|keywords|robots|google-site-verification|twitter:[^"]+)"[^>]*\/?>/gi, "").replace(/<meta\s+property="(?:og:[^"]+|product:[^"]+)"[^>]*\/?>/gi, "").replace(/<link\s+rel="canonical"[^>]*\/?>/gi, "").replace(/<script\s+id="gpa-structured-data"[^>]*>[\s\S]*?<\/script>/gi, "");
  html = html.replace("</head>", `${seoHeadBlock}
  </head>`);
  if (seo.noscriptHtml) {
    html = html.replace("</body>", `    ${seo.noscriptHtml}
  </body>`);
  }
  return html;
}

// server.ts
dotenv.config();
var __filename2 = fileURLToPath2(import.meta.url);
var __dirname2 = path3.dirname(__filename2);
var PORT = 3e3;
var isProduction = process.env.NODE_ENV === "production";
function isHtmlPageRequest(req) {
  if (req.method !== "GET" && req.method !== "HEAD") return false;
  const p = req.path || "/";
  if (p.startsWith("/api/") || p.startsWith("/@") || p.startsWith("/src/") || p.startsWith("/admin_page/") || p.startsWith("/node_modules/") || p.startsWith("/assets/") || p.startsWith("/fonts/")) {
    return false;
  }
  if (/\.[a-z0-9]{1,8}$/i.test(p)) {
    return false;
  }
  return true;
}
function createGenAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI2({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build"
      }
    }
  });
}
async function startServer() {
  const app = express();
  app.use(express.json({ limit: "5mb" }));
  app.post("/api/advisor", async (req, res) => {
    try {
      const body = req.body || {};
      const query = typeof body.query === "string" ? body.query.trim() : "";
      if (!query) {
        res.status(400).json({
          error: "Vui l\xF2ng nh\u1EADp m\xF4 t\u1EA3 c\xF4ng vi\u1EC7c ho\u1EB7c y\xEAu c\u1EA7u k\u1EF9 thu\u1EADt c\u1EA7n t\u01B0 v\u1EA5n."
        });
        return;
      }
      const ai = createGenAIClient();
      if (!ai) {
        res.status(503).json({
          error: "D\u1ECBch v\u1EE5 t\u01B0 v\u1EA5n AI ch\u01B0a \u0111\u01B0\u1EE3c c\u1EA5u h\xECnh kh\xF3a API tr\xEAn m\xE1y ch\u1EE7. B\u1EA1n v\u1EABn c\xF3 th\u1EC3 s\u1EED d\u1EE5ng b\u1ED9 l\u1ECDc th\xF4ng minh ho\u1EB7c g\u1ECDi Hotline 1800-6868 \u0111\u1EC3 g\u1EB7p k\u1EF9 thu\u1EADt vi\xEAn."
        });
        return;
      }
      const catalog = Array.isArray(body.catalog) ? body.catalog.slice(0, 20) : [];
      const userLevelLabel = body.userLevel === "pro" ? "Th\u1EE3 chuy\xEAn nghi\u1EC7p / Nh\xE0 th\u1EA7u c\xF4ng tr\xECnh" : body.userLevel === "diy" ? "Ng\u01B0\u1EDDi d\xF9ng gia \u0111\xECnh / T\u1EF1 s\u1EEDa ch\u1EEFa (DIY)" : "Ng\u01B0\u1EDDi m\u1EDBi b\u1EAFt \u0111\u1EA7u / Ng\u01B0\u1EDDi l\u1EDBn tu\u1ED5i c\u1EA7n m\xE1y d\u1EC5 d\xF9ng, an to\xE0n";
      const prompt = `
Kh\xE1ch h\xE0ng thu\u1ED9c nh\xF3m: ${userLevelLabel}
Nhu c\u1EA7u c\u1EA7n t\u01B0 v\u1EA5n: "${query}"

Danh m\u1EE5c thi\u1EBFt b\u1ECB hi\u1EC7n c\xF3 t\u1EA1i GPA (Gia Ph\xFAc \xC2n) Tools (ch\u1EC9 g\u1EE3i \xFD c\xE1c m\xE3 ID c\xF3 trong danh s\xE1ch n\xE0y n\u1EBFu ph\xF9 h\u1EE3p):
${JSON.stringify(catalog, null, 2)}

H\xE3y ph\xE2n t\xEDch k\u1EF9 b\xE0i to\xE1n th\u1EF1c t\u1EBF c\u1EE7a kh\xE1ch h\xE0ng (v\u1EADt li\u1EC7u l\xE0m vi\u1EC7c, t\u1EA7n su\u1EA5t s\u1EED d\u1EE5ng, y\xEAu c\u1EA7u an to\xE0n, c\xE2n n\u1EB7ng c\u1EA7m n\u1EAFm, ngu\u1ED3n pin hay \u0111i\u1EC7n 220V, ng\xE2n s\xE1ch), sau \u0111\xF3 \u0111\u01B0a ra khuy\u1EBFn ngh\u1ECB r\xF5 r\xE0ng, d\u1EC5 hi\u1EC3u cho m\u1ECDi l\u1EE9a tu\u1ED5i b\u1EB1ng ti\u1EBFng Vi\u1EC7t chu\u1EA9n x\xE1c.
`;
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction: "B\u1EA1n l\xE0 K\u1EF9 s\u01B0 tr\u01B0\u1EDFng t\u01B0 v\u1EA5n thi\u1EBFt b\u1ECB c\u01A1 kh\xED & d\u1EE5ng c\u1EE5 \u0111i\u1EC7n c\u1EA7m tay t\u1EA1i c\u1EEDa h\xE0ng GPA (Gia Ph\xFAc \xC2n) Tools. Lu\xF4n tr\u1EA3 l\u1EDDi b\u1EB1ng ti\u1EBFng Vi\u1EC7t r\xF5 r\xE0ng, m\u1EA1ch l\u1EA1c, kh\xF4ng d\xF9ng bi\u1EC7t ng\u1EEF kh\xF3 hi\u1EC3u, \u01B0u ti\xEAn an to\xE0n lao \u0111\u1ED9ng v\xE0 t\u01B0 v\u1EA5n trung th\u1EF1c theo \u0111\xFAng th\xF4ng s\u1ED1 k\u1EF9 thu\u1EADt.",
          thinkingConfig: {
            thinkingLevel: ThinkingLevel2.HIGH
          },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: {
                type: Type.STRING,
                description: "K\u1EBFt lu\u1EADn t\u01B0 v\u1EA5n ng\u1EAFn g\u1ECDn, d\u1EC5 hi\u1EC3u trong 2-3 c\xE2u d\xE0nh cho kh\xE1ch h\xE0ng."
              },
              technicalReasons: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "3 \u0111\u1EBFn 4 lu\u1EADn \u0111i\u1EC3m k\u1EF9 thu\u1EADt gi\u1EA3i th\xEDch l\xFD do n\xEAn ch\u1ECDn lo\u1EA1i m\xE1y/c\xF4ng su\u1EA5t n\xE0y."
              },
              safetyNotes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "2 l\u01B0u \xFD an to\xE0n v\xE0 ph\u1EE5 ki\u1EC7n b\u1EA3o h\u1ED9 c\u1EA7n thi\u1EBFt khi s\u1EED d\u1EE5ng."
              },
              recommendedIds: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "Danh s\xE1ch t\u1ED1i \u0111a 3 m\xE3 id s\u1EA3n ph\u1EA9m ph\xF9 h\u1EE3p nh\u1EA5t l\u1EA5y ch\xEDnh x\xE1c t\u1EEB danh m\u1EE5c \u0111\u1EA7u v\xE0o."
              }
            },
            required: ["summary", "technicalReasons", "safetyNotes", "recommendedIds"]
          }
        }
      });
      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText);
      res.json({
        summary: parsed.summary || "",
        technicalReasons: Array.isArray(parsed.technicalReasons) ? parsed.technicalReasons : [],
        safetyNotes: Array.isArray(parsed.safetyNotes) ? parsed.safetyNotes : [],
        recommendedIds: Array.isArray(parsed.recommendedIds) ? parsed.recommendedIds : []
      });
    } catch (error) {
      console.error("L\u1ED7i khi g\u1ECDi API t\u01B0 v\u1EA5n k\u1EF9 thu\u1EADt:", error);
      const message = error instanceof Error ? error.message : "Kh\xF4ng th\u1EC3 x\u1EED l\xFD y\xEAu c\u1EA7u t\u01B0 v\u1EA5n v\xE0o l\xFAc n\xE0y.";
      res.status(500).json({
        error: `H\u1EC7 th\u1ED1ng t\u01B0 v\u1EA5n AI t\u1EA1m th\u1EDDi gi\xE1n \u0111o\u1EA1n (${message}). Vui l\xF2ng th\u1EED l\u1EA1i sau ho\u1EB7c g\u1ECDi k\u1EF9 thu\u1EADt vi\xEAn 1800-6868.`
      });
    }
  });
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "van-luc-tools-storefront" });
  });
  app.get("/api/public/seo", async (_req, res) => {
    const db = await getDb();
    res.setHeader("Cache-Control", "public, max-age=120");
    res.json(buildPublicSeoPayload(db));
  });
  app.get("/api/public/promotions", async (_req, res) => {
    const db = await getDb();
    res.setHeader("Cache-Control", "no-store");
    const activeCampaigns = db.campaigns.filter((c) => c.isActive);
    const activeCoupons = db.coupons.filter(
      (c) => c.isActive && c.usedCount < c.usageLimit
    );
    const popupBanners = db.banners.filter((b) => b.isVisible && b.position === "popup").sort((a, b) => a.sortOrder - b.sortOrder);
    const promoBanners = db.banners.filter(
      (b) => b.isVisible && (b.position === "popup" || b.position === "sub_banner" || b.position === "category_banner")
    ).sort((a, b) => a.sortOrder - b.sortOrder);
    const promoBlocks = db.contentBlocks.filter(
      (b) => b.isVisible && (b.type === "promo_products" || b.type === "popup" || b.type === "header")
    ).sort((a, b) => a.sortOrder - b.sortOrder);
    const discountedProducts = db.products.filter((p) => {
      if (!p.isPublished) return false;
      const effectivePrice = p.promoPrice && p.promoPrice > 0 ? p.promoPrice : p.price;
      const compareBase = p.originalPrice ?? p.price;
      return effectivePrice < compareBase || typeof p.discountPercent === "number" && p.discountPercent > 0 || typeof p.promoPrice === "number" && p.promoPrice > 0 && p.promoPrice < p.price;
    });
    res.json({
      syncedAt: (/* @__PURE__ */ new Date()).toISOString(),
      campaigns: activeCampaigns.map((c) => ({
        id: c.id,
        name: c.name,
        bannerTitle: c.bannerTitle,
        bannerImageUrl: c.bannerImageUrl,
        ticketImageUrl: c.ticketImageUrl,
        scopeLabel: c.scopeLabel,
        startAt: c.startAt,
        endAt: c.endAt
      })),
      coupons: activeCoupons.map((cp) => ({
        id: cp.id,
        code: cp.code,
        name: cp.name,
        discountType: cp.discountType,
        discountValue: cp.discountValue,
        minOrderValue: cp.minOrderValue,
        usageLimit: cp.usageLimit,
        usedCount: cp.usedCount,
        scope: cp.scope,
        targetIds: cp.targetIds,
        ticketImageUrl: cp.ticketImageUrl,
        promoImageUrl: cp.promoImageUrl,
        startAt: cp.startAt,
        endAt: cp.endAt
      })),
      popupBanners: popupBanners.map((b) => ({
        id: b.id,
        title: b.title,
        eyebrow: b.eyebrow,
        subtitle: b.subtitle,
        imageUrl: b.imageUrl,
        linkUrl: b.linkUrl,
        actionLabel: b.actionLabel,
        position: b.position,
        targetCategoryId: b.targetCategoryId,
        startAt: b.startAt,
        endAt: b.endAt
      })),
      promoBanners: promoBanners.map((b) => ({
        id: b.id,
        title: b.title,
        eyebrow: b.eyebrow,
        subtitle: b.subtitle,
        imageUrl: b.imageUrl,
        linkUrl: b.linkUrl,
        actionLabel: b.actionLabel,
        position: b.position,
        targetCategoryId: b.targetCategoryId,
        startAt: b.startAt,
        endAt: b.endAt
      })),
      promoBlocks: promoBlocks.map((bl) => ({
        id: bl.id,
        type: bl.type,
        title: bl.title,
        summary: bl.summary,
        bodyText: bl.bodyText,
        imageUrl: bl.imageUrl,
        ctaLabel: bl.ctaLabel,
        linkUrl: bl.linkUrl,
        startAt: bl.startAt,
        endAt: bl.endAt
      })),
      discountedProducts: discountedProducts.map((p) => {
        const effectivePrice = p.promoPrice && p.promoPrice > 0 && p.promoPrice < (p.originalPrice ?? p.price) ? p.promoPrice : p.price;
        const baseOriginal = p.originalPrice && p.originalPrice > effectivePrice ? p.originalPrice : p.price > effectivePrice ? p.price : void 0;
        const discountPercent = p.discountPercent && p.discountPercent > 0 ? p.discountPercent : baseOriginal && baseOriginal > effectivePrice ? Math.round((baseOriginal - effectivePrice) / baseOriginal * 100) : 0;
        return {
          id: p.id,
          slug: p.slug,
          sku: p.sku,
          name: p.name,
          brand: p.brand,
          categoryId: p.categoryId,
          subCategory: p.subCategory,
          powerSource: p.powerSource,
          price: effectivePrice,
          originalPrice: baseOriginal,
          promoPrice: p.promoPrice,
          discountPercent,
          imageUrl: p.imageUrl,
          inStock: p.stockQuantity > 0,
          shortSummary: p.shortSummary,
          description: p.description,
          origin: p.origin,
          warrantyMonths: p.warrantyMonths,
          rating: p.rating,
          reviewCount: p.reviewCount,
          specs: p.specs,
          variants: p.variants
        };
      })
    });
  });
  app.get("/robots.txt", async (req, res) => {
    const db = await getDb();
    const origin = resolveRequestOrigin(req, db);
    const sitemapLine = `Sitemap: ${origin}/sitemap.xml`;
    let robotsText = (db.seoConfig.robotsTxt || "User-agent: *\nAllow: /\nDisallow: /admin").trim();
    if (/^Sitemap:/im.test(robotsText)) {
      robotsText = robotsText.replace(/^Sitemap:.*$/im, sitemapLine);
    } else {
      robotsText = `${robotsText}
${sitemapLine}`;
    }
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(`${robotsText}
`);
  });
  app.get("/sitemap.xml", async (req, res) => {
    const db = await getDb();
    if (!db.seoConfig.sitemapEnabled) {
      res.status(404).end();
      return;
    }
    const origin = resolveRequestOrigin(req, db);
    const { xml } = buildSitemapXml(db, origin);
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(xml);
  });
  app.use("/api/admin", createAdminRouter());
  app.use(async (req, res, next) => {
    if (!isHtmlPageRequest(req)) {
      next();
      return;
    }
    try {
      const db = await getDb();
      const matched = findMatchingRedirect(req.path, db);
      if (matched) {
        res.redirect(matched.statusCode, matched.toPath);
        return;
      }
    } catch {
    }
    next();
  });
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(async (req, res, next) => {
      if (!isHtmlPageRequest(req)) {
        next();
        return;
      }
      try {
        const indexPath = path3.resolve(__dirname2, "index.html");
        const rawTemplate = fs3.readFileSync(indexPath, "utf-8");
        const transformed = await vite.transformIndexHtml(req.originalUrl, rawTemplate);
        const db = await getDb();
        const seoHtml = injectStorefrontSeoHtml(transformed, req, db);
        res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).end(seoHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err);
        next(err);
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path3.resolve(__dirname2, "dist");
    app.use(express.static(distPath, { index: false }));
    app.get("*", async (req, res) => {
      const indexHtml = path3.join(distPath, "index.html");
      if (fs3.existsSync(indexHtml)) {
        try {
          const rawHtml = fs3.readFileSync(indexHtml, "utf-8");
          const db = await getDb();
          const seoHtml = injectStorefrontSeoHtml(rawHtml, req, db);
          res.status(200).set({ "Content-Type": "text/html; charset=utf-8" }).send(seoHtml);
        } catch {
          res.sendFile(indexHtml);
        }
      } else {
        res.status(404).send("Kh\xF4ng t\xECm th\u1EA5y giao di\u1EC7n \u0111\xE3 bi\xEAn d\u1ECBch.");
      }
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GPA (Gia Ph\xFAc \xC2n) Tools Storefront \u0111ang ch\u1EA1y t\u1EA1i http://localhost:${PORT}`);
  });
}
startServer();
