# "Unlimited golf in the Algarve" (topic #46). Built 2 Dec 2026. DRAFT until user approves. Sources read 2 Dec 2026 (sources/):
# - Vale do Lobo Play & Stay 2026/27 PDF (../stay-play-2026-11/sources/vdl_play_stay.pdf, rendered vdl_p1.png): per person sharing, 1-2 bed apartments,
#   valid 1.11.2026-31.10.2027; 3/2 €503 (1-15 Nov), €450 (16 Nov-Feb), €503 Mar, €558 Apr-May, €569 1-15 Jun, N/A 16 Jun-Aug, €608 Sep, €591 Oct;
#   5/3 791/712/791/880/908/N/A/967/928; 7/5 1221/1089/1221/1353/1369/N/A/1467/1434. Breakfast €16 extra; full charge within 30 days.
#   Seasonal offers (3, 5 & 7-night packages only): 1 round per day, free buggy & TaylorMade set (subject to availability); unlimited daily rounds equal to
#   number of nights ('3 nights, 3 unlimited golf days'); additional rounds booked only on the day, after the end of the previous round; subject to course availability.
# - Pestana: pestanagolf.com 'Membership - Unlimited golf at the best prices' links to /members/ (annual subscriptions). 2026 subscription PDF (pest26b.png):
#   Pestana Premium all courses (Gramacho, Vale da Pinta, Silves, Alto, Vila Sol, Beloura) €3,990 single / €6,990 couple. pestana.com Vila Sol, Carvoeiro and
#   Gramacho hotel pages and promotions page: no unlimited-golf offer (rendered with puppeteer). Unlimited packages are sold by agencies; portugalgolf.net
#   (licensed agency RNAVT 10624) Vila Sol package: unlimited golf at Vila Sol, Pinta, Gramacho, Alto, Ferragudo, Silves; first tee time pre-booked daily,
#   second round booked in-house subject to availability. Agency prices NOT quoted (user rule).
# - Amendoeira offers page: 'Enjoy unlimited golf, special seasonal rates' (offers load via booking engine, none listed when rendered). Golf page:
#   membership with unlimited access + 3-month option. Agencies (Golfshake, Golfbreaks, teetimes.pt) sell 3/5/7-night unlimited, shared buggy subject to availability.
# - Penina official offers: daily round / fixed rounds, NOT unlimited. Robinson Quinta da Ria: fixed rounds. Palmares: only an undated press item -> left out.
# - Pine Cliffs Premium Membership 2026 PDF: valid 6 months, Junior €630, Adult €945, €100 enrolment (new members), unlimited rounds except competitions,
#   unlimited range balls. (Classic €590 is a voucher scheme, not unlimited.)
# - Green fees: web/scripts/data/prices-2026-27.json (official price lists / booking engines).
# - Daylight: daylight.py (NOAA, Vilamoura, 15th of month); 36 holes = 2 x 4h30 + 45 min.
import json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'near-hotels-2026-11'))
from near_lib import P, H2, H3, C, G, fee, hero_from
DL = json.load(open(os.path.join(HERE, 'daylight.json')))
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
def t12(hm):
    h, m = map(int, hm.split(':')); s = 'am' if h < 12 else 'pm'; h = h % 12 or 12
    return f'{h}{s}' if m == 0 else f'{h}.{m:02d}{s}'

VDL = f"{C('Royal', 'vale-do-lobo-royal')} and {C('Ocean', 'vale-do-lobo-ocean')}"
PEST = f"{C('Vila Sol', 'vila-sol')}, {C('Vale da Pinta', 'vale-da-pinta')}, {C('Gramacho', 'gramacho')}, {C('Silves', 'silves')}, {C('Alto', 'alto-golf')} and {C('Ferragudo', 'pestana-ferragudo')}"
AMD = f"{C('Faldo', 'amendoeira-faldo')} and {C('O’Connor', 'amendoeira-oconnor')}"

c = []
c.append(P("An unlimited golf package lets you play as many rounds as you like during your stay, usually on a resort's own courses. In the Algarve these deals are sold with a hotel room or apartment, and the small print matters: when you can book a second round, whether a buggy is included and which dates are left out. This guide explains how the offers work, gives examples we found, and shows whether 36 holes in a day is realistic in each month. **Last checked: 2 December 2026.**"))

c.append(H2("How unlimited golf works in the Algarve"))
c.append(P("In most packages one tee time is booked for you each day. Any extra round is booked **on the day**, at the golf reception, once you've finished the first one, and only if there's a free tee time. So \"unlimited\" really means as many rounds as the course has room for, not a guaranteed second round."))
c.append(P("Check how the package counts the days, too. At Vale do Lobo, for example, you get as many unlimited golf days as nights in your package: three nights, three days. And don't confuse unlimited golf with a **round a day**: some hotels, such as Penina, sell rates that include one daily round, which is a fixed amount of golf."))

c.append(H2("Where to find unlimited golf"))
c.append({'type': 'table', 'caption': 'Unlimited golf in the Algarve: examples', 'headers': ['Where', 'Courses', 'How it is sold', 'What to know'], 'rows': [
 ['Vale do Lobo', VDL, "The resort's own Play & Stay packages, 3, 5 or 7 nights in an apartment", 'Unlimited rounds on as many days as nights; extra rounds booked on the day; buggy and TaylorMade clubs included. From €450 per person for 3 nights in winter'],
 ['Pestana', PEST, 'Through tour operators and golf travel agencies', 'First tee time booked for you each day; second round booked at the hotel if there is space'],
 ['Amendoeira', AMD, "The resort's offers page and travel agencies", 'Agencies say shared buggies are included, subject to availability. Ask the resort for current terms'],
], 'note': "Not a complete list. From resort and agency websites, checked 2 December 2026. Offers change often, so confirm what's included with the resort or agency before you book."})

c.append(H2("Vale do Lobo Play & Stay"))
c.append(P(f"Vale do Lobo publishes the clearest terms. Its Play & Stay packages put you in a one or two-bedroom apartment on the resort, with golf on the {VDL} courses. The base packages include a set number of rounds: two in three nights, three in five and five in seven. On top of that, the 2026/27 price list has a **seasonal offer** for the three, five and seven-night packages: a round every day, a free buggy and a TaylorMade set, and **unlimited rounds on as many days as you have nights**. Extra rounds can only be booked on the day, after you finish the previous one, and everything depends on the course having space. Ask whether the offer applies to your dates when you book."))
c.append({'type': 'table', 'caption': 'Vale do Lobo Play & Stay 2026/27, per person sharing', 'headers': ['Dates', '3 nights', '5 nights', '7 nights'], 'rows': [
 ['1 to 15 November 2026', '€503', '€791', '€1,221'],
 ['16 November 2026 to February 2027', '€450', '€712', '€1,089'],
 ['March 2027', '€503', '€791', '€1,221'],
 ['April and May 2027', '€558', '€880', '€1,353'],
 ['1 to 15 June 2027', '€569', '€908', '€1,369'],
 ['16 June to August 2027', 'Not available', 'Not available', 'Not available'],
 ['September 2027', '€608', '€967', '€1,467'],
 ['October 2027', '€591', '€928', '€1,434'],
], 'note': "Vale do Lobo's 2026/27 Play & Stay price list (Standard apartments), valid 1 November 2026 to 31 October 2027. Breakfast isn't included (€16 per person per day). Cancelling within 30 days of arrival costs the full price."})
c.append(P(f"For more on this and other packages, see our guide to {G('stay and play golf packages in the Algarve', 'stay-and-play-golf-packages-in-the-algarve')}."))

c.append(H2("Pestana"))
c.append(P(f"Pestana runs {PEST} courses, and tour operators sell unlimited golf packages at its hotels, such as Pestana Vila Sol in Vilamoura and the Pestana Carvoeiro resort. We didn't find these packages on Pestana's own website, so book them through an agency and compare what each one includes. One agency's 2026/27 terms are typical: your first tee time each day is booked for you, and a second round is booked at the hotel if there's space. Check which courses are included and whether a buggy is."))
c.append(P(f"For comparison, a single round on a Pestana course costs {fee('alto-golf')} at Alto, {fee('gramacho')} at Gramacho, Vale da Pinta or Silves, and {fee('vila-sol')} at Vila Sol, depending on the month, on Pestana's own price list."))

c.append(H2("Amendoeira"))
c.append(P(f"Amendoeira Golf Resort, near Silves, mentions unlimited golf on its offers page, with play on its {AMD} courses. Travel agencies sell three, five and seven-night unlimited packages there, and several say shared buggies are included, subject to availability. Ask the resort which offers are running for your dates. A single round on either course costs {fee('amendoeira-faldo')}, depending on the month."))

c.append(H2("Can you play 36 holes in a day?"))
c.append(P("Light is the first limit. Two rounds at a steady pace of 4 hours 30 minutes each, plus about 45 minutes for lunch in between, add up to almost 10 hours. Counting back from last light (about half an hour after sunset) gives the latest first tee time that still lets you finish both rounds:"))
c.append({'type': 'table', 'caption': 'Daylight for 36 holes, central Algarve (mid-month)', 'headers': ['Month', 'Sunrise', 'Last light', 'Latest first tee time for 36 holes'],
 'rows': [[MONTHS[m - 1], t12(DL[str(m)]['sunrise']), t12(DL[str(m)]['dusk']), t12(DL[str(m)]['latest_first_tee'])] for m in range(1, 13)],
 'note': 'Calculated for Vilamoura on the 15th of each month (NOAA solar formula). Assumes two rounds of 4 hours 30 minutes and 45 minutes between them. Your pace and the course may differ.'})
c.append(P("From **November to January** you'd need to tee off by about 8am, very soon after sunrise, and get a second tee time straight after lunch. From **April to September** there's plenty of light. Availability is the second limit: because extra rounds are booked on the day, a busy course may have no space in the afternoon, especially in spring and autumn, the busiest seasons."))
c.append(P(f"If you only want a few extra holes late in the day, a twilight round may be easier: see {G('twilight golf in the Algarve', 'twilight-golf-in-the-algarve')} and {G('how long a round takes', 'how-long-does-a-round-of-golf-take-in-the-algarve')}."))

c.append(H2("Is unlimited golf worth it?"))
c.append(P("**Count the rounds you'll really play.** Unlimited golf pays off if you'll play more than one round on at least some days. If you'd play one round a day anyway, compare the package with a room plus a green fee each day."))
c.append(P(f"**Do the sum.** At Vale do Lobo in December, three nights cost €450 per person. If the seasonal offer gives you a round each day, three rounds at the course's December rate of €116 would come to about €350 on their own, before any extra rounds. Do the same sum with the rate for your dates on the {C('green fees', 'vale-do-lobo-royal/green-fees')} page."))
c.append(P("**Check the extras.** Ask whether the buggy is included for every round or only the first, whether you can switch courses, and what happens if rain closes the course: see " + G('what happens if it rains', 'what-happens-if-it-rains-on-your-algarve-golf-trip') + "."))
c.append(P("**Be realistic.** Two rounds a day, several days in a row, is tiring. Many golfers who buy unlimited golf end up playing one round most days and a second round once or twice."))

c.append(H2("Staying longer: memberships with unlimited golf"))
c.append(P("If you're staying for months, a membership can work out cheaper than a package. Some examples from the clubs' own price lists:"))
c.append(P(f"**Pestana:** the 2026 Pestana Premium subscription covers all its Algarve courses, and Beloura near Lisbon, for **€3,990** single or €6,990 for a couple for the year."))
c.append(P(f"**Pine Cliffs:** the Premium Membership gives unlimited rounds on the resort's {C('9-hole course', 'pine-cliffs')}, except during competitions, and unlimited range balls, for **€945** per adult for six months (€630 for juniors), plus a €100 joining fee for new members."))
c.append(P("**Amendoeira** offers annual membership and a three-month option; ask the resort for prices."))
c.append(P(f"Vilamoura Golf and Benamor also sell memberships with unlimited golf: see {G('long-stay golf in the Algarve', 'long-stay-golf-in-the-algarve')}."))

c.append(H2("Unlimited golf in the Algarve: common questions"))
c.append(H3("Can you get unlimited golf in the Algarve?"))
c.append(P("Yes. Vale do Lobo sells it directly in its Play & Stay packages, and tour operators sell unlimited golf packages at Pestana hotels and Amendoeira. Extra rounds usually depend on the course having space."))
c.append(H3("Can I book my second round in advance?"))
c.append(P("Usually not. Vale do Lobo says extra rounds can only be booked on the day, after you finish the previous round, and Pestana packages sold by agencies have similar terms. Ask at the golf reception as soon as you finish."))
c.append(H3("Is a buggy included in unlimited golf?"))
c.append(P("It depends. Vale do Lobo's seasonal offer includes a free buggy, and agencies selling Amendoeira packages mention shared buggies subject to availability. Check before you book: see " + G('golf buggy hire in the Algarve', 'golf-buggy-hire-in-the-algarve') + "."))
c.append(H3("Where can I play unlimited golf near Vilamoura?"))
c.append(P("Vale do Lobo, a short drive east, sells unlimited golf in its packages, and tour operators sell unlimited packages at Pestana Vila Sol, on the edge of Vilamoura."))

json.dump(c, open(os.path.join(HERE, 'content.json'), 'w'), ensure_ascii=False, indent=1); print(len(c), 'blocks')
if '--save' in sys.argv:
    from near_lib import save_draft
    hero_from(os.path.join(HERE, 'img/faldo.jpg'), os.path.join(HERE, 'hero.jpg'))
    print(save_draft('unlimited-golf-in-the-algarve', 'Unlimited golf in the Algarve', "How unlimited golf packages work in the Algarve, where to find them, whether you can play 36 holes a day and when they're worth it.", c,
      os.path.join(HERE, 'hero.jpg'), 'Four golfers on a green at the Amendoeira Faldo course, with the Algarve hills behind', 'Unlimited golf in the Algarve: how it works and where to find it',
      "Unlimited golf in the Algarve: Vale do Lobo, Pestana and Amendoeira packages, how second rounds are booked, and whether 36 holes a day is realistic."))
