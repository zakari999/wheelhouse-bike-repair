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

## 2. Additional Improvement: Workshop Price Update Form

- **Purpose:** Provides Kwame with a simple form for preparing workshop price updates without manually searching through the service catalogue.
- **Price generation:** Automatically generates price fields from the structured service catalogue, including fixed-price services and bicycle-specific prices.
- **Price validation:** Checks that entered prices are valid and greater than zero.
- **Price preview:** Displays the existing price alongside the proposed new price so Kwame can review changes before preparing the request.
- **WhatsApp message generation:** Creates a message containing only services whose prices have changed, making it easier to communicate updates to the developer.
- **Benefit:** Reduces manual work, helps prevent incorrect price communication and makes price updates easier to review.
- **Important limitation:** The form only prepares the price update request. The developer must update the service catalogue and publish the website before the new prices appear to customers.
- **Validation limitation:** The current validation and login checks are dummy implementations for testing purposes. Full authentication and server-side validation will be implemented once the backend is established.