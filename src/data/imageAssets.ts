/**
 * @file src/data/imageAssets.ts
 * @description Central public URLs for storefront images.
 * [FE-39] Purpose: Keeps image references rooted at frontend/public/assets/images.
 * Related: data/products.ts, data/storeShowcase.ts, catalog components.
 * Future images belong in frontend/public/assets/images and should be registered here.
 */
export const PUBLIC_IMAGES = {
  heroWorkshop: '/assets/images/hero_power_tools_workshop_1796048679878.jpg',
  angleGrinder: '/assets/images/product_angle_grinder_1796048679713.jpg',
  cordlessDrill: '/assets/images/product_cordless_drill_1796048679613.jpg',
  handToolSet: '/assets/images/product_hand_tool_set_1796048681253.jpg',
  laserLevel: '/assets/images/product_laser_level_1796048680399.jpg',
  pressureWasher: '/assets/images/product_pressure_washer_1796048680528.jpg',
} as const;
