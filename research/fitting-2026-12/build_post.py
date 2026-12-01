# "Golf club fitting in the Algarve" (topic #88). Built 1 Dec 2026. DRAFT until user approves. Official pages read 1 Dec 2026 (sources/*.txt):
# - quintadolago.com/en/golf/academy: TaylorMade Performance Center run by trained TaylorMade technicians, hundreds of club and iron
#   combinations, launch monitor and ball-flight technology; academy open daily 8:00-18:00. Online booking lists lessons only (no fitting price).
# - pinheirosaltosgolfacademy.com: end bay = fully equipped Titleist fitting centre; Vokey wedge fittings with 20+ wedge/bounce types; Scotty
#   Cameron putters to try; Titleist/FootJoy shop; fitting price not published.
# - Vilamoura Golf Academy 2026 rates PDF: 'Custom Fitting Callaway / Titleist' 1 hour €60. Academy page: TrackMan, Flightscope, Titleist's
#   fitting technology; a 'Callaway Fitting Open Week' 25-28 May at Pinhal (no year given).
# - Espiche flyer 2026: custom club fitting using TrackMan data, free with club purchase, €50 per hour without; repairs (regrip, reshaft,
#   loft and lie, length, re-grooving). Academy page: Callaway and Ping.
# - monte-rei.com golf academy: Swing Studio with teaching and club-fitting technology; custom fitting by PGA professionals.
#   (2015 Clubhouse Algarve article on a Titleist national fitting centre at Monte Rei NOT used: too old.)
# - nevadabobs.pt/fitting: TrackMan studio in Almancil; Pro Fitting 1-3 h in Almancil 'from €120'; fittings 45 min-2 h in Almancil or at
#   partner courses (calendar); putter fitting 30-45 min in Almancil and Estoril (TrackMan/FlightScope); 'We confirm within 24 hours'.
# - golfstudio.pt (Vilamoura): Pro Coaching Suite 'for lessons, fittings, and video analysis'.
# - carvoeiro-golf-shop.com: services list custom fitting, custom made clubs, repairs, regrips, reshafts, putting area.
# - sophiesgolfshop.com: 'Golf fitting days' and re-gripping (no details).
# - amendoeiraresort.com/en/golf: academy instructors cover 'equipment evaluation, equipment fitting'; TrackMan.
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'near-hotels-2026-11'))
from near_lib import P, H2, H3, C, G
A = lambda t, s: f'[{t}](/golf-academies/{s})'
S = lambda t, s: f'[{t}](/shops/{s})'
SOPHIE = S("Sophie's Golf Shop", 'sophies-golf-shop')
NBG = S("Nevada Bob's Golf", 'nevada-bobs-almancil')
c = []
c.append(P("If you're thinking about new clubs, a golf holiday is a good time for a fitting: you have time, good weather and practice grounds on the doorstep. Several Algarve academies and golf shops offer custom fitting, with launch monitors such as TrackMan and clubs from the big brands. This guide lists where to go, what's on offer and what it costs where the venue publishes a price. **Last checked: 1 December 2026.**"))
c.append(H2("Where to get fitted in the Algarve"))
c.append({'type': 'table', 'caption': 'Club fitting in the Algarve', 'headers': ['Where', 'Area', 'Brands or technology', 'Price'], 'rows': [
 [NBG, 'Almancil', 'TrackMan studio, several brands', 'Pro Fitting from €120'],
 [A('Quinta do Lago Golf Academy', 'quinta-do-lago-golf-academy'), 'Quinta do Lago', 'TaylorMade Performance Centre', 'Ask the academy'],
 [A('Pinheiros Altos Golf Academy', 'pinheiros-altos-golf-academy'), 'Quinta do Lago', 'Titleist, Vokey wedges', 'Ask the academy'],
 [A('Vilamoura Golf Academy', 'vilamoura-golf-academy'), 'Vilamoura', 'Callaway and Titleist', '€60 an hour'],
 [A('Espiche Golf Academy', 'espiche-golf-academy'), 'Lagos', 'Callaway and Ping, TrackMan', 'Free if you buy, otherwise €50 an hour'],
 [A('Monte Rei Golf Academy', 'monte-rei-golf-academy'), 'Vila Nova de Cacela', 'Swing Studio', 'Ask the academy'],
 [S('Carvoeiro Golf Shop', 'carvoeiro-golf-shop'), 'Carvoeiro', 'Custom fitting and custom-built clubs', 'Ask the shop'],
], 'note': "Not a complete list. From each venue's own website, checked 1 December 2026. Prices are for the fitting session; new clubs are extra."})

c.append(H2("Quinta do Lago and Almancil"))
c.append(P(f"**Nevada Bob's Golf** has a TrackMan fitting studio at its {S('Almancil store', 'nevada-bobs-almancil')}. Its website lists three kinds of session: a **Pro Fitting** of one to three hours in Almancil, from **€120**; shorter fittings of 45 minutes to two hours for drivers, irons, wedges or a mix, in Almancil or at partner courses on set dates; and a 30 to 45-minute putter fitting in Almancil or at its Estoril store near Lisbon. You can book online, and the shop says it confirms within 24 hours."))
c.append(P(f"At the **{A('Quinta do Lago Golf Academy', 'quinta-do-lago-golf-academy')}**, the TaylorMade Performance Centre is run by trained TaylorMade technicians, who test hundreds of club and iron combinations with a launch monitor. The academy opens daily from 8am to 6pm. The price isn't online, so ask when you book."))
c.append(P(f"Next door, the **{A('Pinheiros Altos Golf Academy', 'pinheiros-altos-golf-academy')}** has a Titleist fitting centre in one of its teaching bays, with a choice of heads and shafts for irons, hybrids, fairway woods and drivers. It also does Vokey wedge fittings with more than 20 wedge and bounce options, and you can try Scotty Cameron putters on the putting green nearby."))

c.append(H2("Vilamoura"))
c.append(P(f"The **{A('Vilamoura Golf Academy', 'vilamoura-golf-academy')}**, at the Pinhal course, charges **€60** for a one-hour Callaway or Titleist custom fitting on its 2026 price list, and uses TrackMan and Flightscope. It has also run fitting weeks with a single brand, such as a Callaway Fitting Open Week, so check its programme."))
c.append(P(f"**Golf Studio Vilamoura**, an indoor TrackMan centre on the N125, offers fittings in its coaching suite, which makes it an option on a rainy day: see {G('golf simulators and rainy-day ideas', 'rainy-day-in-the-algarve-golf-simulators-and-indoor-things-to-do')}."))

c.append(H2("Western Algarve: Lagos and Carvoeiro"))
c.append(P(f"At the **{A('Espiche Golf Academy', 'espiche-golf-academy')}** near Lagos, a Callaway or Ping fitting with TrackMan data is **free if you buy clubs**, or **€50 an hour** if you don't. The academy also repairs clubs: regripping, reshafting, loft and lie checks and changes to length."))
c.append(P(f"**{S('Carvoeiro Golf Shop', 'carvoeiro-golf-shop')}** lists custom fitting, custom-made clubs, repairs, regrips and reshafts. Near Lagos, **{SOPHIE}** in Odiáxere advertises golf fitting days, so ask when the next one is."))

c.append(H2("Eastern Algarve and Silves"))
c.append(P(f"At **{C('Monte Rei', 'monte-rei')}**, the academy's Swing Studio has teaching and club-fitting technology, and its PGA professionals fit clubs to your swing. See the {A('Monte Rei Golf Academy', 'monte-rei-golf-academy')}."))
c.append(P(f"The {A('Amendoeira Golf Academy', 'amendoeira-golf-academy')} near Silves includes equipment evaluation and fitting in its coaching, with TrackMan."))

c.append(H2("Getting fitted on holiday: what to check"))
c.append(P("**What the price covers.** Most venues charge for the session and sell the clubs separately. Espiche, for example, doesn't charge for the fitting if you buy."))
c.append(P("**Delivery time.** Custom clubs are often built to order. Ask how long they'll take and whether the venue can send them home if they won't be ready before you fly."))
c.append(P("**Bringing them home.** If you fly back with a new set, check your airline's rules for golf bags before you buy: see our airline guides, such as [Ryanair](/guide/ryanair-golf-clubs-what-it-costs-to-fly-with-your-own-set-to-the-algarve), [easyJet](/guide/golf-clubs-on-easyjet-rules-sizes-and-what-it-actually-costs) and [Jet2](/guide/jet2-golf-clubs-fees-weight-limits-and-why-you-shouldn-t-leave-booking-late)."))
c.append(P(f"**Book ahead.** Sessions take from 30 minutes for a putter to three hours for a full fitting, so book a slot rather than turning up."))
c.append(P(f"Not ready to buy? You can hire a good set for your trip instead: compare [golf club hire in the Algarve](/club-rental), or see all [golf shops](/shops) and [golf academies](/golf-academies)."))

c.append(H2("Club fitting in the Algarve: common questions"))
c.append(H3("How much does a club fitting cost in the Algarve?"))
c.append(P("Among the venues that publish a price, a one-hour fitting costs €60 at the Vilamoura Golf Academy and €50 at Espiche, where it's free if you buy clubs. Nevada Bob's Pro Fitting in Almancil starts at €120."))
c.append(H3("Where can I get a TaylorMade fitting in the Algarve?"))
c.append(P("At the TaylorMade Performance Centre at the Quinta do Lago Golf Academy."))
c.append(H3("Where can I get a Titleist fitting in the Algarve?"))
c.append(P("Pinheiros Altos Golf Academy has a Titleist fitting centre, including Vokey wedges, and the Vilamoura Golf Academy offers Callaway and Titleist fittings."))
c.append(H3("Can I get a putter fitting?"))
c.append(P("Yes. Nevada Bob's offers 30 to 45-minute putter fittings at its Almancil store."))
json.dump(c, open(os.path.join(HERE, 'content.json'), 'w'), ensure_ascii=False, indent=1); print(len(c), 'blocks')
if '--save' in sys.argv:
    from near_lib import save_draft
    print(save_draft('golf-club-fitting-in-the-algarve', 'Golf club fitting in the Algarve', "Where to get custom-fitted for golf clubs in the Algarve: TrackMan studios, brand fitting centres, what's on offer and what it costs.", c,
      os.path.join(HERE, 'hero.jpg'), 'A row of shiny golf irons and golf balls on grass', 'Golf club fitting in the Algarve: where to go and what it costs',
      "Club fitting in the Algarve: TaylorMade at Quinta do Lago, Titleist at Pinheiros Altos, TrackMan studios in Almancil and Vilamoura, and prices from €50."))
