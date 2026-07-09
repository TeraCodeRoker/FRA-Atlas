import sys
import requests
from pathlib import Path
from datetime import datetime

sys.path.insert(0, str(Path(__file__).resolve().parent / "src"))
from croprec.engine import DistrictConditions
from croprec.recommend import recommend

DISTRICT_COORDS = {
    "bhiwani":   (28.79, 76.13),
    "hisar":     (29.15, 75.72),
    "una":       (31.47, 76.27),
    "shimla":    (31.10, 77.17),
    "delhi":     (28.61, 77.23),
    "jaipur":    (26.91, 75.78),
    "lucknow":   (26.85, 80.95),
    "nagpur":    (21.15, 79.09),
    "pune":      (18.52, 73.85),
    "patna":     (25.59, 85.13),
}

def get_nasa_power(lat, lon, season):
    year = datetime.now().year - 1
    if season == "kharif":
        start, end = f"{year}0601", f"{year}0930"
    elif season == "rabi":
        start, end = f"{year}1001", f"{year}1231"
    else:
        start, end = f"{year}0301", f"{year}0531"

    url = (
        f"https://power.larc.nasa.gov/api/temporal/monthly/point"
        f"?parameters=PRECTOTCORR,T2M"
        f"&community=AG"
        f"&longitude={lon}&latitude={lat}"
        f"&start={start[:4]}&end={start[:4]}"
        f"&format=JSON"
    )
    resp = requests.get(url, timeout=15)
    data = resp.json()["properties"]["parameter"]

    rain_vals = list(data["PRECTOTCORR"].values())
    temp_vals = list(data["T2M"].values())

    rainfall_mm = sum(rain_vals) * 30
    temperature_c = sum(temp_vals) / len(temp_vals)
    return round(rainfall_mm, 1), round(temperature_c, 1)


def main():
    print("=== Crop Recommender with NASA POWER ===\n")
    print("Available districts:", ", ".join(DISTRICT_COORDS.keys()))
    district = input("District name       : ").strip().lower()

    if district not in DISTRICT_COORDS:
        print(f"\nDistrict '{district}' not found.")
        print("Add it to DISTRICT_COORDS with lat/lon from Google Maps.")
        return

    lat, lon = DISTRICT_COORDS[district]

    print("Groundwater options : safe / semi-critical / critical / over-exploited")
    groundwater = input("Groundwater         : ").strip()
    print("Soil options        : sandy / sandy loam / loam / clay loam / clay")
    soil        = input("Soil type           : ").strip()
    print("Season options      : rabi / kharif / zaid")
    season      = input("Season              : ").strip()
    irrigation  = float(input("Irrigation (%)      : "))

    print(f"\nFetching climate data from NASA POWER for {district} ({lat}, {lon})...")
    try:
        rainfall_mm, temperature_c = get_nasa_power(lat, lon, season)
        print(f"Rainfall  : {rainfall_mm} mm")
        print(f"Temp      : {temperature_c} C")
    except Exception as e:
        print(f"NASA POWER fetch failed: {e}")
        print("Enter manually instead:")
        rainfall_mm   = float(input("Rainfall (mm)   : "))
        temperature_c = float(input("Temperature (C) : "))

    cond = DistrictConditions(
        district=district.title(),
        rainfall_mm=rainfall_mm,
        groundwater=groundwater,
        irrigation_pct=irrigation,
        soil=soil,
        season=season,
        temperature_c=temperature_c,
    )

    result = recommend(cond)
    print(f"\nDistrict  : {result.district}")
    print(f"Used ML   : {result.used_ml}")
    print(f"Water     : {result.available_water_mm} mm\n")
    print(f"{'Rank':<5} {'Crop':<25} {'Final':>7} {'Rule':>7} {'ML':>7}")
    print("-" * 55)
    for i, r in enumerate(result.recommendations[:5], 1):
        ml = f"{r.ml_score:.1f}" if r.ml_score is not None else "N/A"
        print(f"{i:<5} {r.crop:<25} {r.final_score:>7.1f} {r.rule_score:>7.1f} {ml:>7}")

    print()
    print("Top pick reasons:")
    for reason in result.recommendations[0].reasons:
        print(f"  - {reason}")

if __name__ == "__main__":
    main()