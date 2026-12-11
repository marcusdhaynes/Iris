# Iris phone reputation screening
Android only: Settings > Call Screening & Media > Manage Phone Screening & Whitelist. Grant Android's optional call-screening role. Manual whitelist wins over category rules; explicit manual block removes the whitelist entry. Android normally does not present saved contacts to the screening service, and emergency/hidden numbers are not blocked by the reputation rules.

Official public feeds: FTC daily DNC CSV files (up to 35 days / 25 files), FCC unwanted-call Socrata dataset vakf-fz8e (up to 90 days / 50,000 grouped caller rows). The FCC is categorized as other unwanted calls, FTC uses reported complaint subjects. Debt reduction is distinct from debt collection. Categories are off by default, and auto-blocking requires at least three reports in an enabled category. Reports are not verified, spoofing is possible, and they do not prove a number is operated by a scammer or bill collector. No third-party caller lookups or contact uploads. Data is local, updated via Android JobScheduler (initial and manual refresh on any network, daily refresh on unmetered networks), and ignored after seven days without successful source refresh. Each source is replaced transactionally on success. Native screening responds without network access and fails open on errors or timeout. Only NANP numbers are supported by these feeds.

FTC: https://www.ftc.gov/policy-notices/open-government/data-sets/do-not-call-data
FCC: https://opendata.fcc.gov/Consumer/Consumer-Complaints-Data-Unwanted-Calls/vakf-fz8e

Iris-account whitelist is separate from carrier number whitelist; the Iris number and an unverified profile phone number are not treated as proof of carrier caller identity. Live download schema, device role behavior and APK build still need qualification.
