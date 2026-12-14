# Wheelhouse Bike Repair – Data Structure Decisions and Improvement

## 1. How I Structured the Data

- **One central catalogue:** Services, prices and repair guides are stored in one place instead of repeating the same information across different files.

- **What a service means:** A service represents a specific repair or maintenance job offered by the workshop. It contains a name, description, category, icon, pricing information and a list of other jobs it covers.

- **Three pricing types:** 
  - Fixed price – the price stays the same for all supported bicycle types.
  - Bike-dependent price – the price changes depending on the bicycle type.
  - Inspection required – Kwame must examine the bicycle before giving a price.

- **Optional information:** Properties such as the "New" badge and highlighted card are optional because not every service needs them.

- **Required information:** Important details such as the service name, description, pricing type and included jobs must always be provided. Even when no other job is included, the inclusion list must be present but empty.

- **Bicycle types:** Every bike-dependent service must provide an answer for all supported bicycle types. If a service is unavailable for a particular type, it is marked as "Not offered" instead of being left blank.

- **Price storage:** Prices are stored in pesewas instead of decimal cedis to avoid calculation and rounding problems.

- **Why these rules matter:** They help prevent missing information, incorrect prices, forgotten bicycle types and customers being charged twice for work already covered by another service.

## 2. Additional Improvement: Bike-Aware Quote and Enquiry Builder

- Previously, the estimator used prices entered separately from the main service information.

- With the structured catalogue, the estimator can now use the actual service information to calculate prices based on the customer's bicycle type.

- Customers can select their bicycle type and the repairs they need.

- The estimator displays applicable prices, identifies jobs that require inspection and explains when a service is unavailable for a particular bicycle.

- It also prevents customers from being charged twice for work already covered by another selected service.

- Customers can prepare an enquiry containing their bicycle type, selected repairs, priced subtotal and jobs that still need inspection.

- **Business value:** Customers get a better idea of possible costs before visiting the workshop, while Kwame receives clearer enquiries and can better understand what each customer needs.

- The displayed subtotal is not a final price because some repairs may still require inspection and confirmation.