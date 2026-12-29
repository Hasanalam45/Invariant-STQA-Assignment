// The catalogue of systems under test and the rules (properties) that must
// always hold for each one. Rule ids match the Python test names
// (test_<id>) in tests-py/ and the fast-check properties in src/engines/.

import * as bank from './bank.js';
import * as cart from './cart.js';
import * as sorting from './sorting.js';
import * as csv from './csv.js';
import * as signup from './signup.js';

export const SYSTEMS = [
  {
    id: 'bank',
    name: 'Bank account',
    summary: 'Deposits, withdrawals and transfers between accounts, in cents.',
    bug: 'The funds check compares with the largest deposit, not the current balance.',
    module: bank,
    rules: [
      { id: 'never_negative', title: 'Balance is never negative', text: 'Whatever operations run, no account ends with less than 0.' },
      { id: 'deposit_withdraw_inverse', title: 'Deposit then withdraw restores balance', text: 'Depositing x and then withdrawing x leaves the balance where it was.' },
      { id: 'balance_matches_history', title: 'Balance equals history total', text: 'Every balance equals the sum of that account\'s recorded transactions.' },
      { id: 'transfers_conserve_money', title: 'Transfers conserve money', text: 'Transfers move money between accounts but never create or destroy it.' },
    ],
  },
  {
    id: 'cart',
    name: 'Shopping cart',
    summary: 'Items, quantities and coupon codes (SAVE10, FLAT20).',
    bug: 'The FLAT20 coupon is not capped at the subtotal.',
    module: cart,
    rules: [
      { id: 'total_never_negative', title: 'Total is never negative', text: 'No mix of items and coupons makes the customer owe less than 0.' },
      { id: 'discount_within_subtotal', title: 'Discount never exceeds subtotal', text: 'A coupon can take off at most what the items cost.' },
      { id: 'subtotal_is_sum_of_lines', title: 'Subtotal is the sum of lines', text: 'Subtotal equals price × quantity added up over every line.' },
      { id: 'add_remove_inverse', title: 'Add then remove restores the cart', text: 'Adding an item and removing it again leaves the total unchanged.' },
      { id: 'order_does_not_matter', title: 'Order of adding does not matter', text: 'Adding the same items in any order gives the same total.' },
    ],
  },
  {
    id: 'sorting',
    name: 'Sorting',
    summary: 'A hand-written merge sort over lists of integers.',
    bug: 'Equal values from the two halves are merged into one.',
    module: sorting,
    rules: [
      { id: 'output_is_ordered', title: 'Output is in order', text: 'Each element is less than or equal to the next one.' },
      { id: 'same_length', title: 'Length is preserved', text: 'Sorting never adds or drops elements.' },
      { id: 'same_elements', title: 'Same elements, new order', text: 'The output is a permutation of the input.' },
      { id: 'idempotent', title: 'Sorting twice changes nothing', text: 'sort(sort(x)) equals sort(x).' },
    ],
  },
  {
    id: 'csv',
    name: 'CSV codec',
    summary: 'Encodes a row of text fields as one CSV line and decodes it back.',
    bug: 'Fields containing a double quote are not escaped.',
    module: csv,
    rules: [
      { id: 'round_trip', title: 'Decode(encode(row)) gives the row back', text: 'Any list of text fields survives the trip to CSV and back.' },
      { id: 'field_count_preserved', title: 'Field count is preserved', text: 'The decoded row has as many fields as the original.' },
      { id: 'plain_fields_joined', title: 'Plain fields are joined with commas', text: 'Fields without special characters are written as-is.' },
    ],
  },
  {
    id: 'signup',
    name: 'Sign-up validator',
    summary: 'Validates username, email and password on registration.',
    bug: 'An 8-character password is treated as too short.',
    module: signup,
    rules: [
      { id: 'valid_signups_accepted', title: 'Valid sign-ups are accepted', text: 'A well-formed username, email and strong password always pass.' },
      { id: 'short_passwords_rejected', title: 'Short passwords are rejected', text: 'Any password under 8 characters is refused.' },
      { id: 'bad_emails_rejected', title: 'Emails without @ are rejected', text: 'Text with no "@" is never accepted as an email.' },
      { id: 'normalize_idempotent', title: 'Username normalising is stable', text: 'Normalising a username twice gives the same result as once.' },
    ],
  },
];

export const byId = (id) => SYSTEMS.find((s) => s.id === id);

export const publicSystem = (s) => ({
  id: s.id, name: s.name, summary: s.summary, bug: s.bug, rules: s.rules,
});
