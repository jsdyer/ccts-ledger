"""Keep the CCTS credit with saved data, including scheduled refreshes."""
NOTICE = "Contains information licensed by CCTS under its data license."
LICENCE = "https://www.ccts-cprst.ca/report/annual-report-2024-2025/#:~:text=CCTS%20Data%20Licence"


def credited(data):
    return {**data, "attribution": NOTICE, "licenseUrl": LICENCE}
