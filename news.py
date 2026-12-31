"""Tarun OS current affairs. GitHub runs this a few times a day (see .github/workflows/news.yml).
It reads the public news feeds below and keeps only the headline, link, source and date, sorted into GS 1 to 4.
It uses no passwords and never touches your study data. To add or remove a source, edit FEEDS."""
import hashlib, html, json, os, re, sys, time, urllib.request, urllib.robotparser
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

IST = timezone(timedelta(hours=5, minutes=30))
AGENT = 'Mozilla/5.0 (compatible; TarunOS-news/1.0; personal study reader)'
# source, feed address, paper and topic to use when the words in the headline do not decide (0 = leave it unsorted)
FEEDS = [
    ('PIB', 'https://www.pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3&reg=3', 0, ''),      # without reg=3 at the end, PIB sends the Hindi list
    ('RBI', 'https://www.rbi.org.in/pressreleases_rss.xml', 3, 'Economy'),
    ('The Hindu', 'https://www.thehindu.com/news/national/feeder/default.rss', 0, ''),
    ('The Hindu', 'https://www.thehindu.com/news/international/feeder/default.rss', 0, ''),
    ('The Hindu editorial', 'https://www.thehindu.com/opinion/editorial/feeder/default.rss', 0, ''),
    ('The Hindu opinion', 'https://www.thehindu.com/opinion/lead/feeder/default.rss', 0, ''),
    ('The Hindu', 'https://www.thehindu.com/business/feeder/default.rss', 0, ''),
    ('The Hindu', 'https://www.thehindu.com/sci-tech/feeder/default.rss', 3, 'Science and tech'),
    ('Indian Express', 'https://indianexpress.com/section/india/feed/', 0, ''),
    ('Indian Express explained', 'https://indianexpress.com/section/explained/feed/', 0, ''),
    ('Indian Express editorial', 'https://indianexpress.com/section/opinion/editorials/feed/', 0, ''),
    ('Down To Earth', 'https://www.downtoearth.org.in/feed', 3, 'Environment'),
    ('Mongabay India', 'https://india.mongabay.com/feed/', 3, 'Environment'),
]
# paper, topic, words. A * at the end means any ending. Longer phrases count for more.
TOPICS = [
    (1, 'Art and culture', 'unesco|heritage|archaeolog*|asi excavat*|excavation*|inscription*|temple architecture|sculpture*|painting*|folk|classical dance|classical music|classical language*|gi tag|geographical indication*|manuscript*|museum*|monument*|stupa*|buddhist|buddhism|jain|sangam|harappa*|indus valley|festival*|handicraft*|handloom*|sahitya akademi|kala akademi|sangeet natak|intangible cultural'),
    (1, 'History', 'freedom fighter*|freedom struggle|independence movement|birth anniversary|death anniversary|jayanti|partition of india|colonial*|mughal*|maratha empire|chola*|ambedkar|gandhi’s|mahatma|savarkar|subhas chandra|bhagat singh|birsa munda|world war|quit india|historian*|history of'),
    (1, 'Geography', 'earthquake*|volcan*|cyclone*|monsoon*|el nino|el niño|la nina|la niña|western disturbance*|cold wave|coldwave|heatwave*|heat wave*|dense fog|cloudburst*|glacier*|glacial|rainfall|river basin|tectonic|landslide*|ocean current*|snowfall|imd forecast*|seismic|aquifer*|groundwater|indian ocean dipole|urbanis*|urbaniz*'),
    (1, 'Society', 'caste census|census|women’s safety|gender|dowry|child marriage|patriarch*|communal*|secularis*|regionalis*|migration|migrant*|population|fertility rate|tribal*|tribe*|adivasi*|dalit*|sex ratio|lgbtq*|transgender|elderly|ageing|slum*|domestic violence|social media ban|joint family'),
    (2, 'Polity', 'constitution*|supreme court|high court*|parliament*|lok sabha|rajya sabha|ordinance*|bill|bills|amendment*|governor*|president murmu|election commission|sir exercise|special intensive revision|electoral roll*|delimitation|federal*|fundamental right*|judicia*|collegium|chief justice|cji|anti-defection|speaker|panchayat*|municipal*|assembly election*|simultaneous election*|one nation one election|attorney general|tribunal*|uniform civil code|waqf|pil|article \\d+|finance commission|cag|comptroller|model code of conduct|bail|sedition|citizenship|caa|nrc|reservation|quota|sc verdict|sc says|sc asks|hc'),
    (2, 'Governance', 'scheme*|yojana|e-governance|digital public infrastructure|aadhaar|rti|right to information|transparency|niti aayog|policy|guideline*|dpdp|data protection|ngo*|fcra|self-help group*|self help group*|mission karmayogi|cabinet approves|union cabinet|regulator*|civil service*|bureaucra*|welfare|lokpal|cbfc|mgnrega|vb-g ram g'),
    (2, 'Health and education', 'health*|hospital*|disease*|vaccin*|tuberculosis|malaria|dengue|cancer|nutrition|malnutrition|poshan|ayushman*|antimicrobial|who report|medical college*|nmc|education|school*|universit*|ugc|nep|neet|ncert|student*|teacher*|poverty|hunger|anaemia|cbse|iit*|cuet'),
    (2, 'International relations', 'bilateral|india-*|india–*|united nations|unsc|un security council|unga|brics|quad|g20|g7|g-20|sco|asean|saarc|bimstec|wto|imf|world bank|nato|european union|eu|mea|jaishankar|foreign secretary|foreign minister*|ambassador*|embass*|summit|treaty|ceasefire|sanction*|tariff*|china*|pakistan*|bangladesh*|sri lanka*|nepal*|bhutan|myanmar|maldives|afghanistan|taliban|russia*|ukrain*|iran*|israel*|gaza|palestin*|trump|putin|xi jinping|zelensk*|japan*|taiwan|indo-pacific|diaspora|h-1b|visa*|refugee*|diplomat*|extradition|mou|free trade agreement|fta|cepa|venezuela*|syria*'),
    (3, 'Economy', 'gdp|inflation|cpi|wpi|rbi|repo rate|monetary policy|fiscal*|deficit|budget|gst|tax*|rupee|forex|export*|import*|trade deficit|manufactur*|industr*|msme*|startup*|start-up*|bank*|npa*|insolvency|ibc|sebi|stock market*|fdi|fpi|disinvest*|privatis*|unemployment|employment|labour code*|jobs|gig worker*|infrastructure|railway*|highway*|port|ports|airport*|logistics|upi|digital payment*|crypto*|bond*|economic survey|economy|economic|growth|insurance|semiconductor*|critical mineral*|rare earth*|crude|oil price*|lpg|power sector|discom*|electricity|coal|investment*|pli|private sector|gold price*'),
    (3, 'Agriculture', 'farmer*|agricultur*|msp|minimum support price|crop*|kharif|rabi|wheat|paddy|rice|pulses|fertiliser*|fertilizer*|irrigation|food processing|food security|pds|fci|horticultur*|dairy|fisher*|livestock|pm-kisan|seed*|soil|onion*|sugarcane|tea industry|millet*'),
    (3, 'Environment', 'climate*|biodivers*|wildlife|tiger*|elephant*|leopard*|cheetah*|bird*|species|forest*|wetland*|ramsar|mangrove*|coral*|pollution|air quality|aqi|smog|emission*|carbon*|net zero|renewable*|solar power|solar energy|green hydrogen|wind energy|national park*|sanctuar*|biosphere|conservation|ecolog*|ecosystem*|environment*|ngt|cop30|cop31|cop32|unfccc|cites|iucn|plastic*|waste|stubble burning|aravalli*|western ghats|desertification|e20|ethanol|invasive|endangered|great nicobar|sustainab*'),
    (3, 'Science and tech', 'isro|nasa|satellite*|gaganyaan|chandrayaan*|aditya-l1|rocket*|space|spacecraft|telescope*|quantum|artificial intelligence|ai|deepfake*|robot*|biotech*|genome*|gene|genetic*|crispr|nuclear*|reactor*|scientist*|physic*|astronom*|galax*|asteroid*|comet*|5g|6g|supercomput*|nobel|drdo|patent*|nanotech*|stem cell*|semicon|protein*|bacteria*|virus*|black hole*|dna|research*'),
    (3, 'Internal security', 'terror*|naxal*|maoist*|insurgen*|militant*|cyber*|digital arrest*|border security|bsf|crpf|nia|uapa|afspa|money launder*|pmla|drug traffick*|narcotic*|smuggl*|infiltrat*|army|navy|air force|iaf|defence*|missile*|agni|brahmos|warship*|submarine*|fighter jet*|military exercise|drone*|line of control|loc|lac|manipur|coast guard|organised crime|radicalis*|operation sindoor'),
    (3, 'Disaster management', 'disaster*|ndrf|ndma|flood*|stampede|building collapse|rescue operation*|early warning|evacuat*|fire safety|sdrf|relief camp*|avalanche*|glof|mine explosion'),
    (4, 'Integrity in public life', 'corruption|corrupt|bribe*|bribery|graft|disproportionate assets|probity|integrity|conflict of interest|code of conduct|code of ethics|whistleblower*|whistle-blower*|misconduct|nepotism|accountability|lokayukta|vigilance commission|cvc|paper leak*|public trust|impeachment|abuse of power'),
    (4, 'Ethics and values', 'ethic*|moral*|compassion*|empath*|conscience|dignity|euthanasia|passive euthanasia|right to die|organ donat*|corporate governance|corporate social responsibility|csr|honesty|good samaritan*|humanitarian|animal cruelty|philosoph*|hate speech|tolerance|death penalty|manual scaveng*|custodial death*'),
]
NOISE = r"cricket|\bipl\b|\bbcci\b|\bodi\b|\bt20|test match|football|\bfifa\b|tennis|badminton|kabaddi|wicket|box office|bollywood|tollywood|kollywood|trailer|\bott\b|actor|actress|film|movie|web series|horoscope|astrolog|zodiac|recipe|celebrit|wedding|lottery|\bsensex\b|\bnifty\b|share price|stocks to|ipo gmp|gold rate|quiz|crossword|sudoku|watch:|live updates|\blive:|morning digest|top news of the day|photos?:|in pictures|podcast|weekly newsletter|murder|stabbed|raped?\b|gangrape|suicide|dies by|kills (wife|husband|self)|road accident|hit-and-run|theft|robbery|elope|instagram reel|influencer|bigg boss|answer key|admit card|cut-?off|result 20\d\d|how to apply|recruitment 20\d\d"
ROUTINE = r"money market operations|auction result|result of .*auction|variable rate|\bvrrr?\b|government securities|treasury bill|t-bill|premature redemption|weekly statistical|reserve money for|tender|underwriting"

def pattern(w):
    w = w.replace('\\\\', '\\')
    return (r'\b' + w[:-1] + r"\w*") if w.endswith('*') else (r'\b' + w + r"\b")
RULES = [(g, k, [(re.compile(pattern(w)), 1 + .6 * w.count(' ')) for w in ws.split('|')]) for g, k, ws in TOPICS]
NOISE, ROUTINE = re.compile(NOISE), re.compile(ROUTINE)

def sort_news(title, g0=0, k0='', source=''):
    """Paper and topic for a headline. (0, '') is unsorted; None means leave it out."""
    t = title.lower().replace("'", '’')
    if ROUTINE.search(t) or NOISE.search(t): return None
    best = (0, 0, '')
    for g, k, words in RULES:
        n = sum(v for w, v in words if w.search(t))
        if n and g == 4: n += 1.1              # ethics words are rare, so they win over a general match
        if n and g == g0 and k == k0: n += .5
        if n > best[0]: best = (n, g, k)
    return (best[1], best[2]) if best[0] else (g0, k0)

class Refused(Exception): pass

def fetch(url, limit=6_000_000):
    q = urllib.request.Request(url, headers={'User-Agent': AGENT, 'Accept': 'application/rss+xml, application/xml, text/xml, */*;q=0.5'})
    with urllib.request.urlopen(q, timeout=30) as r: return r.read(limit)

ROBOTS = {}
def allowed(url):
    """Respects a site's own rules on automatic reading."""
    host = '{0.scheme}://{0.netloc}'.format(urlsplit(url))
    if host not in ROBOTS:
        p = urllib.robotparser.RobotFileParser()
        try: p.parse(fetch(host + '/robots.txt', 500_000).decode('utf-8', 'replace').splitlines())
        except Exception: p.parse([])
        ROBOTS[host] = p
    return ROBOTS[host].can_fetch('TarunOS-news', url)

def when(text, now):
    try: d = parsedate_to_datetime(text.strip())
    except Exception:
        try: d = datetime.fromisoformat(text.strip().replace('Z', '+00:00'))
        except Exception: return now
    if d.tzinfo is None: d = d.replace(tzinfo=IST)
    return min(d.astimezone(IST), now)

def read_feed(raw, now):
    if b'<!ENTITY' in raw: raise ValueError('unexpected content')
    out = []
    for it in ET.fromstring(raw.lstrip()).iter():
        if it.tag.split('}')[-1] not in ('item', 'entry'): continue
        f = {}
        for c in it:
            n = c.tag.split('}')[-1]; f.setdefault(n, (c.text or c.get('href') or '').strip())
        title = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', html.unescape(html.unescape(f.get('title', ''))))).strip()
        link = f.get('link') or f.get('guid') or ''
        if title and re.match(r'https?://', link): out.append((title[:300], link, when(f.get('pubDate') or f.get('published') or f.get('updated') or f.get('date') or '', now)))
    return out

# PIB is slow at times, and can switch to Hindi. So: try the feed twice, then PIB's own page of today's English releases, and keep only English.
PIB_PAGE = 'https://www.pib.gov.in/allRel.aspx?reg=3&lang=1'
HINDI = re.compile('[\u0900-\u097f]')
def read_page(raw, now):
    out = []
    for n, t in re.findall(r'<a[^>]+href=[\'"][^\'"]*PressReleaseDetail\.aspx\?PRID=(\d+)[^>]*>(.*?)</a>', raw.decode('utf-8', 'replace'), re.S | re.I):
        t = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', html.unescape(t))).strip()
        if t: out.append((t[:300], f'https://pib.gov.in/PressReleaseIframePage.aspx?PRID={n}', now))
    return out
def read_pib(url, now):
    last = None
    for wait, u, read in ((0, url, read_feed), (15, url, read_feed), (5, PIB_PAGE, read_page)):
        time.sleep(wait)
        try:
            if not allowed(u): raise Refused
            l = [x for x in read(fetch(u), now) if not HINDI.search(x[0])]
            if l: return l
        except Exception as e: last = e; print('PIB', u, repr(e)[:200], file=sys.stderr)
    if last: raise last
    return []

def key(title): return re.sub(r'\W+', ' ', title.lower()).strip()[:90]

def main(folder='news'):
    now = datetime.now(IST); os.makedirs(folder, exist_ok=True); months, status = {}, []
    def month(m):
        if m not in months:
            try: months[m] = json.load(open(f'{folder}/{m}.json', encoding='utf-8'))
            except FileNotFoundError: months[m] = []
        return months[m]
    this = now.strftime('%Y-%m'); before = (now.replace(day=1) - timedelta(days=1)).strftime('%Y-%m')
    have = month(this) + month(before); seen = {x['i'] for x in have} | {key(x['t']) for x in have}
    for source, url, g0, k0 in FEEDS:
        new = 0
        try:
            if not allowed(url): raise Refused
            items = read_pib(url, now) if source == 'PIB' else read_feed(fetch(url), now)
            for title, link, at in items:
                i = hashlib.sha1(link.split('?')[0].encode() if 'pib.gov' not in link and 'rbi.org' not in link else link.encode()).hexdigest()[:10]
                if i in seen or key(title) in seen or (now - at).days >= 7: continue
                r = sort_news(title, g0, k0, source)
                if r is None: continue
                seen |= {i, key(title)}; new += 1
                month(at.strftime('%Y-%m')).append({'i': i, 'd': at.strftime('%Y-%m-%d'), 'h': at.strftime('%H:%M'), 't': title, 'u': link, 's': source, 'g': r[0], 'k': r[1]})
            state = 'ok' if items else 'empty'
        except Refused: state = 'not allowed'
        except Exception as e: state = 'no answer'; print(source, url, repr(e)[:200], file=sys.stderr)
        status.append({'s': source, 'u': url, 'state': state, 'new': new}); print(f'{source:26} {state:12} {new} new')
    for m, l in months.items():
        if l:
            l.sort(key=lambda x: (x['d'], x['h'], x['i']), reverse=True)
            with open(f'{folder}/{m}.json', 'w', encoding='utf-8') as f: f.write('[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in l) + '\n]\n')
    json.dump({'at': now.isoformat(timespec='seconds'), 'sources': status}, open(f'{folder}/status.json', 'w'), indent=1)

if __name__ == '__main__': main()
