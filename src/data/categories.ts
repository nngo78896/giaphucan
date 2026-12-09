/**
 * @file src/data/categories.ts
 * @description Cây 12 danh mục sản phẩm chuẩn theo bản vẽ cấu trúc giao diện của GPA (Gia Phúc Ân) Tools:
 * 1. Mua sắm theo thương hiệu
 * 2. Máy hàn & Phụ kiện
 * 3. Dụng cụ dùng pin
 * 4. Dụng cụ dùng điện
 * 5. Dụng cụ cầm tay
 * 6. Dụng cụ khí nén
 * 7. Máy rửa áp lực
 * 8. Máy phát điện
 * 9. Máy cân bằng laser
 * 10. Thiết bị kiểm tra - đo lường
 * 11. Thang
 * 12. Bảo hộ lao động
 * [FE-29] Purpose: Defines the storefront category tree and featured brand list.
 * Related: types/store.ts, CategoryMegaMenu.tsx, Header.tsx, BrandMarqueeStrip.tsx.
*/

import { CategoryNode } from '../types/store';

/**
 * [FE-29-S01] Purpose: Provides the featured 8 brands configuration or data used by this module.
 * Related: types/store.ts, CategoryMegaMenu.tsx, Header.tsx, BrandMarqueeStrip.tsx.
 * File: src/data/categories.ts.
 */
export const FEATURED_8_BRANDS = [
  'Makita',
  'Total',
  'DCK',
  'Dekton',
  'Hukan',
  'Bosch',
  'Milwaukee',
  'DeWalt',
];

/**
 * [FE-29-S02] Purpose: Provides the store categories configuration or data used by this module.
 * Related: types/store.ts, CategoryMegaMenu.tsx, Header.tsx, BrandMarqueeStrip.tsx.
 * File: src/data/categories.ts.
 */
export const STORE_CATEGORIES: CategoryNode[] = [
  {
    id: 'mua-sam-theo-thuong-hieu',
    name: 'Mua sắm theo thương hiệu',
    shortName: 'Theo thương hiệu',
    description: 'Đại lý ủy quyền chính hãng Makita, Total, DCK, Dekton, Hukan, Bosch, Milwaukee, DeWalt.',
    visualKind: 'brand',
    subGroups: [
      {
        title: 'Thương hiệu Nhật & Đức & Mỹ',
        items: [
          { label: 'Makita Nhật Bản', keyword: 'Makita', visualKind: 'drill' },
          { label: 'Bosch Đức chính hãng', keyword: 'Bosch', visualKind: 'laser' },
          { label: 'Milwaukee công nghệ Mỹ', keyword: 'Milwaukee', visualKind: 'drill' },
          { label: 'DeWalt Mỹ bền bỉ', keyword: 'DeWalt', visualKind: 'battery' },
        ],
      },
      {
        title: 'Thương hiệu phổ thông & công trình',
        items: [
          { label: 'Total đa dụng giá tốt', keyword: 'Total', visualKind: 'handtools' },
          { label: 'DCK chuyên công trình', keyword: 'DCK', visualKind: 'grinder' },
          { label: 'Dekton chuyên rửa xe & pin', keyword: 'Dekton', visualKind: 'washer' },
          { label: 'Hukan pin khỏe tiết kiệm', keyword: 'Hukan', visualKind: 'drill' },
        ],
      },
    ],
    featuredBrands: ['Makita', 'Total', 'DCK', 'Dekton'],
    priceBrackets: [
      { label: 'Dưới 1 triệu', min: 0, max: 1000000 },
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'may-han-phu-kien',
    name: 'Máy hàn & Phụ kiện',
    shortName: 'Máy hàn',
    description: 'Máy hàn que Inverter, máy hàn MIG không khí, kìm hàn và mặt nạ hàn tự động tối.',
    visualKind: 'welder',
    subGroups: [
      {
        title: 'Máy hàn điện tử',
        items: [
          { label: 'Máy hàn que Mini 200A', subCategory: 'Máy hàn que', visualKind: 'welder' },
          { label: 'Máy hàn MIG không dùng khí', subCategory: 'Máy hàn MIG', visualKind: 'welder' },
          { label: 'Máy hàn đa chức năng, CO2 & Hàn nhựa', subCategory: 'Máy hàn đa năng & Chuyên dụng', visualKind: 'welder' },
        ],
      },
      {
        title: 'Phụ kiện & Bảo hộ hàn',
        items: [
          { label: 'Mặt nạ hàn tự động tối', keyword: 'hàn', visualKind: 'safety' },
          { label: 'Ke góc, Kìm cáp, Que/Dây hàn & Đồng hồ Argon/CO2', subCategory: 'Phụ kiện hàn', visualKind: 'handtools' },
        ],
      },
    ],
    featuredBrands: ['Jasic', 'Dekton', 'Total', 'Hukan'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'dung-cu-dung-pin',
    name: 'Dụng cụ dùng pin',
    shortName: 'Dụng cụ pin',
    description: 'Máy khoan pin 12V-20V, máy siết bu lông, máy mài pin và hệ sinh thái pin sạc Li-Ion.',
    visualKind: 'battery',
    subGroups: [
      {
        title: 'Máy khoan & Siết bu lông pin',
        items: [
          { label: 'Khoan pin không chổi than 18V', subCategory: 'Khoan pin không chổi than', visualKind: 'drill' },
          { label: 'Khoan pin 12V nhỏ gọn', keyword: '12V', visualKind: 'drill' },
          { label: 'Máy siết bu lông dùng pin', keyword: 'Hukan', visualKind: 'drill' },
        ],
      },
      {
        title: 'Pin & Bộ sạc chính hãng',
        items: [
          { label: 'Pin Lithium 18V / 21V dung lượng cao', subCategory: 'Pin & Sạc', visualKind: 'battery' },
          { label: 'Bộ sạc nhanh chống chai pin', subCategory: 'Pin & Sạc', visualKind: 'battery' },
        ],
      },
    ],
    featuredBrands: ['Milwaukee', 'DeWalt', 'Hukan', 'Makita'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
      { label: 'Trên 6 triệu', min: 6000000, max: null },
    ],
  },
  {
    id: 'dung-cu-dung-dien',
    name: 'Dụng cụ dùng điện',
    shortName: 'Dụng cụ điện',
    description: 'Máy khoan động lực, khoan bê tông SDS, máy mài góc 100mm và máy cưa đĩa 220V.',
    visualKind: 'drill',
    subGroups: [
      {
        title: 'Khoan, Cắt, Cưa & Motor 220V/380V',
        items: [
          { label: 'Motor điện 1 pha & 3 pha (1.5KW - 5HP)', subCategory: 'Motor điện 1 pha & 3 pha', visualKind: 'generator' },
          { label: 'Máy khoan bàn, Khoan từ & Rút lõi bê tông', subCategory: 'Máy khoan chuyên dụng', visualKind: 'drill' },
          { label: 'Máy cắt rãnh tường, Cắt nhôm, Gạch & Tôn', subCategory: 'Máy cắt chuyên dụng', visualKind: 'chop-saw' },
          { label: 'Máy tời điện & Pa lăng xích nâng đỡ', subCategory: 'Máy tời điện & Thiết bị nâng đỡ', visualKind: 'generator' },
        ],
      },
      {
        title: 'Mài, Đánh bóng, Chà nhám, Cưa & Phay',
        items: [
          { label: 'Máy mài góc, Mài 2 đá & Mài khuôn thẳng', subCategory: 'Máy mài chuyên dụng', visualKind: 'grinder' },
          { label: 'Máy đánh bóng, Chà nhám & Máy bào gỗ', subCategory: 'Máy đánh bóng, Chà nhám & Bào', visualKind: 'grinder' },
          { label: 'Máy cưa đĩa/lọng/kiếm & Máy phay gỗ CNC', subCategory: 'Máy cưa & Máy phay điện', visualKind: 'saw' },
          { label: 'Lưỡi cắt nhôm, Đá, Gạch, Bê tông & Nhám xếp', subCategory: 'Phụ kiện máy mài & Lưỡi cắt', visualKind: 'grinder' },
        ],
      },
    ],
    featuredBrands: ['Makita', 'Bosch', 'DCK', 'Total'],
    priceBrackets: [
      { label: 'Dưới 1 triệu', min: 0, max: 1000000 },
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'dung-cu-cam-tay',
    name: 'Dụng cụ cầm tay',
    shortName: 'Đồ nghề cầm tay',
    description: 'Bộ tuýp cờ lê, dụng cụ cơ khí, thiết bị bảo quản, xe đẩy hàng, đinh vít, dụng cụ cắt và sửa chữa.',
    visualKind: 'handtools',
    subGroups: [
      {
        title: 'Bảo quản, Xe đẩy, Bộ dụng cụ & Cơ khí',
        items: [
          { label: 'Xe đẩy, Tủ, Túi & Kệ đựng đồ nghề', subCategory: 'Thiết bị bảo quản đồ nghề', visualKind: 'handtools' },
          { label: 'Bộ dụng cụ đa năng, Cơ khí, Điện & Tua vít', subCategory: 'Bộ dụng cụ sửa chữa', visualKind: 'handtools' },
          { label: 'Cần siết, Cờ lê, Mỏ lết, Ê tô, Cảo & Đe cơ khí', subCategory: 'Dụng cụ cơ khí', visualKind: 'handtools' },
          { label: 'Xe đẩy hàng, Xe rùa & Xe nâng, Kích thủy lực', subCategory: 'Xe đẩy hàng & Xe rùa', visualKind: 'ladder' },
        ],
      },
      {
        title: 'Dụng cụ cắt, Đinh vít, Taro & Tổng hợp',
        items: [
          { label: 'Kéo cắt cành/tôn, Cưa sắt/gỗ & Dao cắt ống', subCategory: 'Dụng cụ cắt cầm tay', visualKind: 'handtools' },
          { label: 'Đinh công nghiệp, Vít tôn/gỗ, Tắc kê & Bu lông', subCategory: 'Đinh vít, Ốc vít & Tắc kê', visualKind: 'handtools' },
          { label: 'Bộ Taro ren, Mũi phay, Đột lỗ & Súng bắn keo', subCategory: 'Dụng cụ taro ren', visualKind: 'handtools' },
          { label: 'Búa, Kìm, Bút thử điện, Bay & Bàn cắt gạch', subCategory: 'Dụng cụ cầm tay tổng hợp', visualKind: 'handtools' },
        ],
      },
    ],
    featuredBrands: ['Total', 'Stanley', 'Milwaukee', 'Makita'],
    priceBrackets: [
      { label: 'Dưới 1 triệu', min: 0, max: 1000000 },
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
    ],
  },
  {
    id: 'dung-cu-khi-nen',
    name: 'Dụng cụ khí nén',
    shortName: 'Khí nén',
    description: 'Máy nén khí không dầu giảm âm 30L-50L, súng xì khô, dây hơi và súng bắn đinh.',
    visualKind: 'compressor',
    subGroups: [
      {
        title: 'Máy nén khí sạch êm ái',
        items: [
          { label: 'Máy nén khí không dầu giảm âm 30L', subCategory: 'Máy nén khí', visualKind: 'compressor' },
          { label: 'Dây hơi xoắn & Súng bơm lốp đồng hồ', keyword: 'nén khí', visualKind: 'compressor' },
        ],
      },
    ],
    featuredBrands: ['Dekton', 'Total', 'DCK', 'Bosch'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'may-rua-ap-luc',
    name: 'Máy rửa áp lực',
    shortName: 'Máy rửa xe',
    description: 'Máy xịt rửa cao áp chỉnh áp motor cảm ứng từ lõi đồng êm ái, bền bỉ.',
    visualKind: 'washer',
    subGroups: [
      {
        title: 'Máy rửa xe gia đình & tiệm',
        items: [
          { label: 'Máy rửa xe chỉnh áp 2800W', subCategory: 'Máy rửa xe cao áp', visualKind: 'washer' },
          { label: 'Dây xịt lõi thép & Bình bọt tuyết', keyword: 'rửa xe', visualKind: 'washer' },
        ],
      },
    ],
    featuredBrands: ['Dekton', 'Bosch', 'Total', 'Hukan'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'may-phat-dien',
    name: 'Máy phát điện',
    shortName: 'Máy phát điện',
    description: 'Máy phát điện gia đình chạy xăng Inverter chống ồn, tiết kiệm nhiên liệu.',
    visualKind: 'generator',
    subGroups: [
      {
        title: 'Dòng máy phát điện dân dụng',
        items: [
          { label: 'Máy phát điện Inverter 2.2KW siêu êm', subCategory: 'Máy phát điện', visualKind: 'generator' },
          { label: 'Máy phát điện công trình 3.5KW - 5KW', keyword: 'phát điện', visualKind: 'generator' },
        ],
      },
    ],
    featuredBrands: ['Total', 'Dekton', 'Makita'],
    priceBrackets: [
      { label: 'Trên 6 triệu', min: 6000000, max: null },
    ],
  },
  {
    id: 'may-can-bang-laser',
    name: 'Máy cân bằng laser',
    shortName: 'Cân bằng Laser',
    description: 'Máy cân mực laser 12 tia xanh 3D siêu sáng dùng trong nhà và ngoài trời.',
    visualKind: 'laser',
    subGroups: [
      {
        title: 'Máy cân bằng tia xanh 3D',
        items: [
          { label: 'Máy Laser 12 tia xanh tự cân bằng', subCategory: 'Máy laser tia xanh', visualKind: 'laser' },
          { label: 'Chân nhôm 1.5m & Đế hít nam châm', keyword: 'laser', visualKind: 'laser' },
        ],
      },
    ],
    featuredBrands: ['Akuza', 'Bosch', 'Hukan', 'Makita'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'thiet-bi-kiem-tra-do-luong',
    name: 'Thiết bị kiểm tra - đo lường',
    shortName: 'Đo lường',
    description: 'Thước đo khoảng cách laser 50m, ampe kìm đo dòng, bút thử điện thông minh.',
    visualKind: 'laser',
    subGroups: [
      {
        title: 'Đo khoảng cách, Cơ khí & Môi trường',
        items: [
          { label: 'Thước đo khoảng cách laser 50m', subCategory: 'Thước đo laser', visualKind: 'laser' },
          { label: 'Đo độ ẩm, Dò khí gas, Âm thanh, Ánh sáng & Gió', subCategory: 'Thiết bị đo kỹ thuật', visualKind: 'laser' },
          { label: 'Thước kẹp, Panme, Đồng hồ so, Đo lỗ & Dưỡng đo', subCategory: 'Thước kẹp, Panme & Đồng hồ so', visualKind: 'handtools' },
          { label: 'Thước thủy, Ke vuông, Thước cuộn & Xe đẩy đo đường', subCategory: 'Thước đo xây dựng & Cơ khí', visualKind: 'handtools' },
        ],
      },
      {
        title: 'Thiết bị đo điện chuyên dụng',
        items: [
          { label: 'Đồng hồ vạn năng, Ampe kìm & Máy thử điện áp', subCategory: 'Thiết bị đo điện', visualKind: 'laser' },
          { label: 'Máy đo điện trở cách điện & Điện trở đất', subCategory: 'Thiết bị đo điện', visualKind: 'laser' },
        ],
      },
    ],
    featuredBrands: ['Bosch', 'Total', 'Milwaukee'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'thang',
    name: 'Thang',
    shortName: 'Thang nhôm',
    description: 'Thang nhôm rút đôi chữ A, thang ghế bản to, thang gấp 4 đoạn, thang cách điện và thang dây thoát hiểm.',
    visualKind: 'ladder',
    subGroups: [
      {
        title: 'Thang nhôm gia đình & công trình',
        items: [
          { label: 'Thang nhôm rút đôi chữ A 4.4m', subCategory: 'Thang nhôm rút', visualKind: 'ladder' },
          { label: 'Thang nhôm ghế 2–6 bậc tay vịn an toàn', subCategory: 'Thang nhôm ghế', visualKind: 'ladder' },
          { label: 'Thang rút đơn, Gấp 4 đoạn, Cách điện & Thoát hiểm', subCategory: 'Thang công trình, Cách điện & Thoát hiểm', visualKind: 'ladder' },
        ],
      },
    ],
    featuredBrands: ['Nikawa', 'Stanley', 'Total'],
    priceBrackets: [
      { label: 'Từ 1 - 3 triệu', min: 1000000, max: 3000000 },
      { label: 'Từ 3 - 6 triệu', min: 3000000, max: 6000000 },
    ],
  },
  {
    id: 'bao-ho-lao-dong',
    name: 'Bảo hộ lao động',
    shortName: 'Bảo hộ lao động',
    description: 'Kính chắn bụi, găng tay, giày mũi thép, nón bảo hộ, khẩu trang mặt nạ và dụng cụ cách điện.',
    visualKind: 'safety',
    subGroups: [
      {
        title: 'Trang bị an toàn & Cách điện',
        items: [
          { label: 'Giày bảo hộ, Nón, Kính, Găng tay & Mặt nạ', subCategory: 'Bảo hộ cá nhân', visualKind: 'safety' },
          { label: 'Găng tay, Ủng, Sào & Ghế cách điện 10-35kV', subCategory: 'Dụng cụ cách điện', visualKind: 'safety' },
        ],
      },
    ],
    featuredBrands: ['Total', 'Milwaukee', 'Stanley'],
    priceBrackets: [
      { label: 'Dưới 1 triệu', min: 0, max: 1000000 },
    ],
  },
];
