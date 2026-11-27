import { requireEnv } from '../config/env';
import type { SauceDemoRole } from '../config/apps';
import type { Credentials } from '../utils/types';

/** Usernames are public and not secret; the shared password comes from the environment. */
export const sauceUser = (username: SauceDemoRole): Credentials => ({
  username,
  password: requireEnv('SAUCEDEMO_PASSWORD'),
});

export const invalidUser: Credentials = { username: 'not_a_user', password: 'wrong_password' };

/** Catalog facts the tests rely on. Kept here so a catalog change is a one-line fix. */
export const products = {
  backpack: { name: 'Sauce Labs Backpack', price: 29.99 },
  bikeLight: { name: 'Sauce Labs Bike Light', price: 9.99 },
  boltTShirt: { name: 'Sauce Labs Bolt T-Shirt', price: 15.99 },
  fleeceJacket: { name: 'Sauce Labs Fleece Jacket', price: 49.99 },
} as const;

export const catalogSize = 6;

export const checkoutInfo = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  postalCode: '10115',
} as const;
export type CheckoutInfo = { firstName: string; lastName: string; postalCode: string };

export const messages = {
  invalidCredentials: 'Username and password do not match any user in this service',
  lockedOut: 'Sorry, this user has been locked out.',
  firstNameRequired: 'First Name is required',
  orderComplete: 'Thank you for your order!',
  loggedOutAccess: (path: string) => `You can only access '${path}' when you are logged in.`,
} as const;
