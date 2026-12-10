import { createBurgerModel, createCupModel, createFriesModel } from './burger-shop-food.js';

// What customers can ask for. One entry per kind; a new menu item only needs an entry here, a
// matching production item (a drag target {kind, consume()}) and, if it should be asked for, a plan.
//   model   (THREE, kit) => Group, the picture in the bubble and the food on the table
//   trash   what is left on the table ('wrapper' | 'cup' | 'carton', see burger-shop-service-props.js)
//   slotZ   where it sits on the table, along the table's z axis (so two items do not overlap)
export const burgerShopMenu = {
  burger: { model: createBurgerModel, trash: 'wrapper', slotZ: -0.1 },
  drink: { model: createCupModel, trash: 'cup', slotZ: 0.17 },
  fries: { model: createFriesModel, trash: 'carton', slotZ: 0.03 },
};

// What one customer orders, in order (the next item is asked for after the previous one was eaten).
export const burgerShopPlans = [
  { id: 'food', weight: 4, wants: ['burger'] },
  { id: 'drink', weight: 3, wants: ['drink'] },
  { id: 'fries', weight: 2, wants: ['fries'] },
  { id: 'food-then-drink', weight: 3, wants: ['burger', 'drink'] },
  { id: 'food-fries-drink', weight: 2, wants: ['burger', 'fries', 'drink'] },
];
