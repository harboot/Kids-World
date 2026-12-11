import { commonShopConfig } from '../../core/shop/shop-config.js';

// Tunable values of the Laundry (seconds unless noted). Nobody pays here: it is self service.
export const laundryConfig = {
  ...commonShopConfig,
  maxInside: 4,               // customers inside at once; the four waiting places are the two benches
  staffRetry: .7,             // how often an idle staff member asks for its post again
  staffSpeed: .9,
};
