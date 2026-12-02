"""Sunrise, sunset and civil dusk (Vilamoura, NOAA algorithm, same as twilight-2026-11/sunset.py) to check whether 36 holes fit in a day.
36 holes = 2 x 4h30 (Vale do Lobo's pace target) + 45 min between rounds = 9h45 from first tee to last putt."""
import math, datetime, json
from zoneinfo import ZoneInfo
LAT, LNG = 37.08, -8.12; TZ = ZoneInfo('Europe/Lisbon')
def sun(d, zenith=90.833, rise=False):
    n = d.timetuple().tm_yday; g = 2*math.pi/365*(n-1+0.5)
    eqt = 229.18*(0.000075+0.001868*math.cos(g)-0.032077*math.sin(g)-0.014615*math.cos(2*g)-0.040849*math.sin(2*g))
    decl = 0.006918-0.399912*math.cos(g)+0.070257*math.sin(g)-0.006758*math.cos(2*g)+0.000907*math.sin(2*g)-0.002697*math.cos(3*g)+0.00148*math.sin(3*g)
    lat = math.radians(LAT)
    ha = math.degrees(math.acos(math.cos(math.radians(zenith))/(math.cos(lat)*math.cos(decl))-math.tan(lat)*math.tan(decl)))
    utc_min = 720 - 4*(LNG + (ha if rise else -ha)) - eqt
    return (datetime.datetime(d.year, d.month, d.day, tzinfo=datetime.timezone.utc) + datetime.timedelta(minutes=utc_min)).astimezone(TZ)
NEED = datetime.timedelta(hours=9, minutes=45); out = {}
for m in range(1, 13):
    d = datetime.date(2027, m, 15); r = sun(d, rise=True); s = sun(d); c = sun(d, 96)
    span = c - r; latest_first = c - NEED
    out[m] = dict(sunrise=r.strftime('%H:%M'), sunset=s.strftime('%H:%M'), dusk=c.strftime('%H:%M'), hours=round(span.total_seconds()/3600, 1), latest_first_tee=latest_first.strftime('%H:%M'))
    print(m, out[m])
json.dump(out, open('daylight.json', 'w'), indent=1)
