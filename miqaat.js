/**
 * Siyanat - Operations | Miqaat Module (Modular External Script)
 * Seamlessly integrates with index.html via window.SiyanatMiqaatBridge.
 * Shares Firebase RTDB persistence (portalData/miqaat), Auth session,
 * Admin Access Control permissions, Tailwind CSS, FontAwesome, Chart.js & SheetJS.
 */
(function () {
    'use strict';

    const HIJRI_YEARS = ['1447', '1448', '1449', '1450', '1451', '1452', '1453', '1454', '1455'];
    const DEFAULT_HIJRI_YEAR = '1448';

    const CHECKLIST_STATUSES = ['Pending', 'Order placed / Work Started', 'Completed'];
    const CHECKLIST_PRIORITIES = ['Urgent', 'High', 'Medium', 'Low'];
    const PRIORITY_SORT_WEIGHT = { 'Urgent': 0, 'High': 1, 'Medium': 2, 'Low': 3 };
    const MIQAAT_SUBHEADER_LABELS = {
        'dashboard': 'Dashboard',
        'checklist': 'Work Checklist',
        'events-details': 'Miqaat Events Details',
        'budget': 'Imtehan Budget',
        'daily-events': 'Aqa Maula – Daily Events'
    };

    function sortChecklistTasks(tasks) {
        return [...(tasks || [])].sort((a, b) => {
            const aDone = normalizeChecklistStatus(a?.status) === 'Completed' ? 1 : 0;
            const bDone = normalizeChecklistStatus(b?.status) === 'Completed' ? 1 : 0;
            if (aDone !== bDone) return aDone - bDone;
            const aW = Object.prototype.hasOwnProperty.call(PRIORITY_SORT_WEIGHT, a?.priority) ? PRIORITY_SORT_WEIGHT[a.priority] : 2;
            const bW = Object.prototype.hasOwnProperty.call(PRIORITY_SORT_WEIGHT, b?.priority) ? PRIORITY_SORT_WEIGHT[b.priority] : 2;
            return aW - bW;
        });
    }

    function recordMiqaatIntimation(payload) {
        try {
            const bridge = getBridge();
            if (bridge && typeof bridge.recordNotification === 'function') {
                return bridge.recordNotification(payload);
            }
        } catch (err) {
            console.warn('Miqaat intimation record failed:', err);
        }
    }
    const DEFAULT_BUDGET_CATEGORIES = [
        'Decor & Lighting',
        'Furnishings',
        'Garbage Disposal',
        'Housekeeping & Bukhoor',
        'HR',
        'Laundry',
        'Lifts',
        'Olda Rooms',
        'Sadaat Kiraam Offices',
        'Staging & Outdoor setup',
        'Transport'
    ];

    // =========================================================================
    // SEED DATA (Transcribed verbatim from provided Reference Images)
    // =========================================================================

    function getSeedVenues() {
        return {
            male: [
                { id: 'vm_1', name: 'Masjid al-Zahra Ground Floor', studentCount: 0 },
                { id: 'vm_2', name: 'al-Iwan al- Taheri Ground Floor', studentCount: 0 },
                { id: 'vm_3', name: 'Mahad al-Zahra 3rd Floor - Inner Qaat', studentCount: 0 },
                { id: 'vm_4', name: 'Library 3rd Floor', studentCount: 0 }
            ],
            female: [
                { id: 'vf_1', name: 'Masjid al-Zahra First Floor', studentCount: 0 },
                { id: 'vf_2', name: 'al-Iwan al- Taheri First Floor', studentCount: 0 },
                { id: 'vf_3', name: 'Saalat al-Zahab', studentCount: 0 },
                { id: 'vf_4', name: 'Library 2nd Floor', studentCount: 0 },
                { id: 'vf_5', name: 'Mahad al-Zahra 4th Floor - Inner Qaat', studentCount: 0 }
            ]
        };
    }

    function getSeedChecklist() {
        const rows = [
            [1, 'Parda / Curtains', 'Plastic Parda additional', 'Abduttayeb Hotelwala', 'Team', '10 Nos', 'Pending', 'Medium'],
            [2, 'Seating & Furniture', 'Procurement of Chairs without handles', 'Mustaali Lohawala', 'Huzaifa Rampurawala', '100 Nos', 'Pending', 'High'],
            [3, 'Seating & Furniture', 'Procurement of Chairs with handles', 'Mustaali Lohawala', 'Huzaifa Rampurawala', '50 Nos', 'Pending', 'High'],
            [4, 'Seating & Furniture', 'Conference Chairs arrangement', 'Mustaali Lohawala', 'Huzaifa Rampurawala', '30 Nos', 'Pending', 'High'],
            [5, 'Seating & Furniture', 'SS Foldable Table repair', 'Abduttayeb Hotelwala', 'Yusuf Moiyedi', 'Foldable SS unit', 'Pending', 'Medium'],
            [6, 'Seating & Furniture', 'Patla SS follow-up', 'Taher Nomani', 'Yusuf Bhai Savai', '1 week timeline', 'Pending', 'High'],
            [7, 'Stage & Mandap', 'Bab Zuwaila Events: Fountain / waterfall stage, foam & cover', 'Mustaali Lohawala', 'Event Team', 'Stage, foam & cover', 'Pending', 'High'],
            [8, 'Stage & Mandap', 'Busaheba stage, cover & new chair setup', 'Mustaali Lohawala', 'Huzaifa Rampurawala', 'Stage, cover & new chair', 'Pending', 'High'],
            [9, 'Stage & Mandap', 'Mandap tables for Tashreef (Purchase before Imtehaan)', 'Mustaali Lohawala', 'Purchasing Team', 'Tashreef tables', 'Pending', 'High'],
            [10, 'Stage & Mandap', 'Stage covers new', 'Taher Nomani', '', '2ft / 4ft', 'Pending', 'Medium'],
            [11, 'Stage & Mandap', 'SS Table cover color selection & matching', 'Abduttayeb Hotelwala', 'Taher Nomani', 'Color check & fit', 'Pending', 'Medium'],
            [12, 'Partition & VIP', 'Dignitaries / Mulaqaat partition setup', 'Abduttayeb Hotelwala', 'Murtaza Kheraluwala, Huzaifa Rampurawala', 'Partition panels', 'Pending', 'High'],
            [13, 'Flooring & Carpets', 'Tehriri Imtehaan: Jazam layout', 'Murtaza Kheraluwala', 'Mustaali Lohawala', 'Exam hall coverage', 'Pending', 'High'],
            [14, 'Flooring & Carpets', 'Tehriri Imtehaan: Sujni & Towels setup', 'Mustaali Lohawala', '', '', 'Pending', 'High'],
            [15, 'Flooring & Carpets', 'Tehriri Imtehaan: Runners placement', 'Mustaali Lohawala', '', '', 'Pending', 'High'],
            [16, 'Flooring & Carpets', 'Terrace Ziyafat Jazam setup', 'Mustaali Lohawala', 'Murtaza Kheraluwala, Huzaifa Rampurawala', 'Terrace dining area', 'Pending', 'High'],
            [17, 'Flooring & Carpets', 'Shz Taha BS – Wajebaat Bethak Jazam setup', 'Mustaali Lohawala', 'Murtaza Kheraluwala', 'Bethak room coverage', 'Pending', 'High'],
            [18, 'Flooring & Carpets', 'Lift galicha cleaning & readiness (verify size for Qasar)', 'Mustaali Lohawala', 'Logistics Team', 'Lift carpet (size check)', 'Pending', 'Medium'],
            [19, 'Religious & Ritual', 'Quran Sipara cleaning (complete before Urus of Qutbuddin Shaheed Aqa)', 'Abduttayeb Hotelwala', '', 'All Siparas', 'Order placed / Work Started', 'Urgent'],
            [20, 'Religious & Ritual', 'Masallah arrangement for Sadaat Kiram', 'Abduttayeb Hotelwala', 'Huzaifa Kothawala', '5 Nos', 'Pending', 'High'],
            [21, 'Religious & Ritual', 'Red Kapda for Aqiqa', 'Abduttayeb Hotelwala', '', '2 Nos', 'Pending', 'Medium'],
            [22, 'Fragrance & Bukhoor', 'Bukhoor: Coal procurement & follow-up', 'Abduttayeb Hotelwala', 'Murtaza Kheraluwala', 'Coal supply', 'Order placed / Work Started', 'High'],
            [23, 'Fragrance & Bukhoor', 'Bukhoor: Agarwood arrangement', 'Abduttayeb Hotelwala', 'Huzaifa Rampurawala', 'Agarwood supply', 'Pending', 'High'],
            [24, 'Fragrance & Bukhoor', 'Bukhoor: Burner operation & execution supervision', 'Murtaza Rampurawala', 'Murtaza Kheraluwala', 'Event session coverage', 'Pending', 'High'],
            [25, 'Fragrance & Bukhoor', 'Aroma diffuser installation (50% – purchase before Imtehaan)', 'Mustaali Lohawala', 'Procurement Team', '50% Aroma diffuser', 'Pending', 'Medium'],
            [26, 'Audio/Visual & Clock', 'Ali Waliyullah frame in Ewaan (Badshah) – shift clock after Urus', 'Taher Nomani', 'Facility Team', '1 Frame & clock shift', 'Pending', 'Low'],
            [27, 'Audio/Visual & Clock', 'Wall clocks over TV in Ewaan', 'Taher Nomani', 'Huzaifa Rampurawala', '2 Clocks', 'Order placed / Work Started', 'Medium'],
            [28, 'Audio/Visual & Tech', 'AC control configuration via iPad', 'Abduttayeb Hotelwala', '', 'iPad control setup', 'Pending', 'Medium'],
            [29, 'Pentagon tasks', 'Maintenance, amenities etc.', 'Huzaifa Kothawala', 'Huzaifa Rampurawala', '', 'Order placed / Work Started', 'High']
        ];
        return rows.map((r, idx) => ({
            id: 'chk_' + (idx + 1),
            itemNo: String(r[0]),
            category: r[1],
            description: r[2],
            assigneeName: r[3],
            assigneeEmail: '',
            collaborators: r[4],
            quantitySpecs: r[5],
            status: r[6],
            priority: r[7]
        }));
    }

    function getSeedTehririEvents() {
        return [
            {
                id: 'te_1',
                srNo: '1',
                description: 'Jazam -\nIwan (both floors)\nMasjid (both floors)\nMahad Qaat (both floors - inner & outer)\nLibrary - 2nd & 3rd floor\nReception & Waqfnaama\nWalkaround 4th floor',
                hastak: 'Murtaza Kheraluwala\nMustaali Lohawala\nShabbir Ratlamwala\nArea Manager',
                requirements: '- New Jazam',
                checklist: '- Jazam placement',
                done: false,
                remarks: ''
            },
            {
                id: 'te_1b',
                srNo: '',
                description: 'Ali Waliyullah Banner\nTazyeen help',
                hastak: '',
                requirements: '',
                checklist: 'Ali Waliyullah Banner Frame & installation',
                done: false,
                remarks: ''
            },
            {
                id: 'te_2',
                srNo: '2',
                description: 'Sadar Paath / Sofa\nSadar Sujni & Maula Towel',
                hastak: 'Murtaza Kheraluwala\nShabbir Ratlamwala',
                requirements: '- Sadar paath, gaadi, sujni, Aqa Maula Towel\n- Sofa, side tables, sujni set, Qadam takya',
                checklist: '- Sujnis Wash\n- Towel given for alteration',
                done: false,
                remarks: ''
            },
            {
                id: 'te_3',
                srNo: '3',
                description: 'Patla & Standee at all venues',
                hastak: 'Murtaza Rampurawala\nArea Manager',
                requirements: '- Standee for block names\n- Patla at each venue to be coordinated by each area manager',
                checklist: '- 50 new patlas in process (Yusuf Sawai)',
                done: false,
                remarks: ''
            },
            {
                id: 'te_4',
                srNo: '4',
                description: 'Bukhoor everday on all venues',
                hastak: 'Murtaza Rampurawala\nArea Manager',
                requirements: '- Bukhoor to be done at all venues before imtehan & in Iwan during imtehan also\n- Bukhoor in Maula pathway through all venues',
                checklist: '- Agar Lakri\n- Bukhoor\n- Extra coal',
                done: false,
                remarks: ''
            },
            {
                id: 'te_5',
                srNo: '5',
                description: 'Table & Chair (for medical requirement)',
                hastak: 'Mustaali Lohawala\nArea Manager',
                requirements: '',
                checklist: '',
                done: true,
                remarks: ''
            },
            {
                id: 'te_6',
                srNo: '6',
                description: 'Mahal al-Shifa Counter (Corridor 3rd Floor, Corridor 4th Floor)',
                hastak: 'Mustaali Lohawala\nArea Manager',
                requirements: '',
                checklist: '- Mandap Tables (3 pcs)',
                done: false,
                remarks: ''
            },
            {
                id: 'te_7',
                srNo: '7',
                description: 'Q Managers for AVIT Setup',
                hastak: 'Mustaali Lohawala\nArea Manager',
                requirements: '',
                checklist: '',
                done: true,
                remarks: ''
            },
            {
                id: 'te_8',
                srNo: '8',
                description: 'Majhudaat Setup in Walkaround',
                hastak: 'Huzefa Rampurawala\nTaher Nomani\nAli Vapiwala',
                requirements: '- Mandap Tables, Softboard',
                checklist: '- Mandap Tables (8 - 10 pcs)',
                done: false,
                remarks: ''
            },
            {
                id: 'te_9',
                srNo: '9',
                description: 'Paper checking rooms Set-up on 6th Floor',
                hastak: 'Murtaza Kheraluwala\nMohd Cyclewala',
                requirements: '- Class Tables & chairs rearrange, class curtains & additional SS curtains\n- 6 Mandap tables for snacks',
                checklist: '- Mandap Tables (6 pcs)\n- Plastic curtains',
                done: false,
                remarks: ''
            },
            {
                id: 'te_10',
                srNo: '10',
                description: 'Aqa Maula TUS muaina during imtehaan',
                hastak: 'Huzefa Rampurawala\nMurtaza Kheraluwala\nArea Manager',
                requirements: '- Runners (as per pathway)\n- Softboard for backdrop in Iwan\n- Mandap Tables for tashreef in Octagon Staircase 2 - 3rd floor\n- Bukhoor\n- Lifts galicha',
                checklist: '- Mandap Tables (10 - 12 pcs)',
                done: false,
                remarks: ''
            }
        ];
    }

    function getSeedOtherEvents() {
        return [
            {
                id: 'oe_1',
                srNo: '1',
                description: 'Magrib Isha / Fajr Namaaz',
                hastak: 'Murtaza Kheraluwala\nMustaali Lohawala\nShabbir Ratlamwala',
                requirements: '- White Runners, Red runners\n- Qibla gaadi & sujni\n- Qibla parda\n- Bukhoor\n- Baricade at points of deedar\n- Salaami Towel',
                checklist: '- Sujnis & Parda wash',
                done: false,
                remarks: ''
            },
            {
                id: 'oe_2',
                srNo: '2',
                description: 'Urus Raat & Qasida tilawat',
                hastak: 'Murtaza Kheraluwala\nMustaali Lohawala\nShabbir Ratlamwala',
                requirements: '- Saadaat Siparah (Hind version)\n- General Siparah',
                checklist: '- Siparah cover cleaning',
                done: false,
                remarks: ''
            },
            {
                id: 'oe_3',
                srNo: '3',
                description: 'Iwan Terrace Pargola Ziyafat',
                hastak: 'Huzefa Rampurawala\nHuzefa Kothawala\nShabbir Ratlamwala',
                requirements: '- Jazam bichaat\n- Bethak, Gaadi, Sujni set, sujni runners\n- Carpet runners\n- Parda for privacy, extra lighting\n- SS Table for shifa\n- Extra jazam bichaat for deedar pass holders',
                checklist: '- Jazam bichaat\n- Parda',
                done: false,
                remarks: ''
            },
            {
                id: 'oe_4',
                srNo: '4',
                description: 'Hostel terrace Ziyafat',
                hastak: 'Huzefa Rampurawala\nYusuf Manasawala',
                requirements: '- Jazam bichaat\n- Bethak, Gaadi, Sujni set, sujni runners\n- Carpet runners\n- Parda for privacy, extra lighting\n- SS Table for shifa\n- Extra jazam bichaat for deedar pass holders',
                checklist: '',
                done: false,
                remarks: ''
            },
            {
                id: 'oe_5',
                srNo: '5',
                description: 'Olda Zafaf Rooms',
                hastak: 'Huzefa Rampurawala\nTaher Nomani\nSakina Unwala',
                requirements: '- Jazam bichaat\n- Bed\n- Side Table\n- Bedsheet & Quilt Set\n- Flower decor\n- Aqa Maula Sofa & Side table\n- Red Runners',
                checklist: '- All Olda rooms essentials to be checked (Taher Nomani & Sakina Unwala)',
                done: false,
                remarks: ''
            },
            {
                id: 'oe_6',
                srNo: '6',
                description: 'Vajebaat Bethak at Bab Zuwaila',
                hastak: 'Huzefa Rampurawala\nMustafa Attarwala',
                requirements: '- Main Stage (Zohair icecreamwala)\n- Waterfall covering stage\n- Sofa & Sidetable, Sujni set\n- Red carpet from Hasanat to Bab Zuwaila steps\n- Canopy\n- Barricades * 5\n- Q Managers\n- Chair & Sujni for Sadaat\n- Shzd Taha bs setup near Octagonal staircase 1\n- Red Runners',
                checklist: '- Reception waterfall stage, foam & cover\n- Red carpet\n- Canopy (2 pcs)\n- Shzd Taha bs setup jazam',
                done: false,
                remarks: ''
            },
            {
                id: 'oe_7',
                srNo: '7',
                description: 'Dignitaries Visit in Mawaid 1st Floor',
                hastak: 'Huzefa Rampurawala\nAli Vapiwala',
                requirements: '- Jazam Bichaat\n- Aqa Maula Sofa & side table\n- Mulaqaat sujni set\n- Audi chairs for guests\n- Golden sujni runners as needed\n- Parda\n- SS Table for hadaya\n- Bukhoor',
                checklist: '- Jazam centerpiece\n- Partition ideas & setup',
                done: false,
                remarks: ''
            },
            {
                id: 'oe_8',
                srNo: '8',
                description: 'Aqiqa at Bab Zuwaila',
                hastak: 'Huzefa Rampurawala\nShabbir Ratlamwala',
                requirements: '- Stage with steps\n- Aqa Maula Sofa & side table\n- Sofa sujni set\n- Aqiqa requirements (takyo with red kapru, safra with plastic, 2 bowls, sukhar, hot water)',
                checklist: '- Stage cover\n- Red kapru',
                done: false,
                remarks: ''
            },
            {
                id: 'oe_9',
                srNo: '9',
                description: 'Busaheba Pannat program',
                hastak: 'Huzefa Rampurawala\nShabbir Ratlamwala',
                requirements: '',
                checklist: '',
                done: false,
                remarks: ''
            },
            {
                id: 'oe_10',
                srNo: '10',
                description: 'Busheba interaction with Talebaat',
                hastak: 'Huzefa Rampurawala\nMohd Cyclewala',
                requirements: '- Busaheba stage\n- Chair & side table\n- Sujni set & sujni runners (from Munira ben Saeid)',
                checklist: '- Busaheba stage, foam & cover\n- Busaheba chair',
                done: false,
                remarks: ''
            },
            {
                id: 'oe_11',
                srNo: '11',
                description: 'Quran Haflat or other program in Iwan',
                hastak: 'Huzefa Rampurawala\nShabbir Ratlamwala',
                requirements: '- Centerpiece jazam\n- Sujni runners\n- Stage',
                checklist: '- Stage covers\n- Steps\n- Jazam centerpiece',
                done: false,
                remarks: ''
            }
        ];
    }

    const LAST_YEAR_1447H_PROGRAMS = [
        {
            hijriDate: '6 Rajab',
            englishDate: '25 December',
            day: 'Thursday',
            routeProgram: '1 Aqiqa at Bab Zuwaila',
            dignitaryVisit: '',
            nightProgram: '- Urs Raat & Qasida Tilawat\n- 3 Olda Zafaf in Rabvat\n- Iwan Terrace Ziyafat + Nikah',
            marolProg: '1 Hour'
        },
        {
            hijriDate: '7 Rajab',
            englishDate: '26 December',
            day: 'Friday',
            routeProgram: '2 Aqiqa in Mawaid Ground floor',
            dignitaryVisit: '',
            nightProgram: '- Vajebaat Bethak at Bab Zuwaila\n- Talebaat Program in Iwan (Aqa Moula tus in gurfah mubarak)\n- 3 Olda Zafaf in Rabvat',
            marolProg: '45 mins'
        },
        {
            hijriDate: '8 Rajab',
            englishDate: '27 December',
            day: 'Saturday',
            routeProgram: '1 Aqiqa in Mawaid Ground floor\n\nExit towards Hasanaat',
            dignitaryVisit: 'Before Imtehaan Route in Talebaat Mawaid (Misr Embassy & Smriti Irani)',
            nightProgram: '- Busaheba Pannat in Saalat al-Zahab\n- 3 Olda Zafaf in Rabvat',
            marolProg: '1.5 hrs'
        },
        {
            hijriDate: '9 Rajab',
            englishDate: '28 December',
            day: 'Sunday',
            routeProgram: '',
            dignitaryVisit: 'Before Imtehaan Route in Talebaat Mawaid (Lawyers)',
            nightProgram: '- Busaheba interaction with Talebaat in Zawaya\n- Majma Markazi Program in Iwan (Aqa Maula in gurfa) : Dikriyo salaam in Rabvat passage; Dikrao salaam in inner qaat\n- 3 Olda Zafaf in Rabvat',
            marolProg: '1 hour'
        },
        {
            hijriDate: '10 Rajab',
            englishDate: '29 December',
            day: 'Monday',
            routeProgram: '- QA - Quran Tilawat near Gurfah entrance\n- Hasanat farzando\n- Quran tilawat in Waqfnaama\n- 1 Aqiqa at Bab Zuwaila',
            dignitaryVisit: 'Before Imtehaan Route in Talebaat Mawaid (Hiranandani)',
            nightProgram: '- Projection Mapping in Courtyard\n- 3 Olda Zafaf in Rabvat\n- Iwan Terrace Ziyafat',
            marolProg: '30 mins'
        },
        {
            hijriDate: '11 Rajab',
            englishDate: '30 December',
            day: 'Tuesday',
            routeProgram: '',
            dignitaryVisit: 'Before Imtehaan Route in Talebaat Mawaid (Oman Consuate)',
            nightProgram: '- Quran Haflat in Mahad Qaat (dikriyo) & Iwan (dikrao) (Before Magrib)\n- Hadi Ashar Ziyafat Hadaya Display in Saalat al-Zahab\n- 6 Olda Zafaf in Rabvat (5th floor & 12th floor)\n- Hostel Terrace Ziyafat + Nikah',
            marolProg: '30 mins'
        },
        {
            hijriDate: '12 Rajab',
            englishDate: '31 December',
            day: 'Wednesday',
            routeProgram: '',
            dignitaryVisit: '',
            nightProgram: '',
            marolProg: ''
        }
    ];

    function createDefaultYearBucket(year) {
        const isDefaultYear = String(year) === DEFAULT_HIJRI_YEAR;
        return {
            venues: getSeedVenues(),
            timetable: [],
            checklist: isDefaultYear ? getSeedChecklist() : [],
            eventsTehriri: isDefaultYear ? getSeedTehririEvents() : [],
            eventsOther: isDefaultYear ? getSeedOtherEvents() : [],
            budget: [],
            dailyEvents: []
        };
    }

    // =========================================================================
    // STATE & BRIDGE HELPERS
    // =========================================================================

    let selectedHijriYear = DEFAULT_HIJRI_YEAR;
    let activeSubTab = 'dashboard'; // 'dashboard' | 'checklist' | 'events-details' | 'budget' | 'daily-events'
    let checklistSearch = '';
    let checklistStatusFilter = '';
    let checklistPriorityFilter = '';
    let checklistOverviewMode = 'all'; // 'all' | 'Pending' | 'Order placed / Work Started' | 'Completed'
    let checklistOverviewSearch = '';
    let eventsDetailsSearch = '';
    let budgetSearch = '';
    let budgetCategoryFilter = '';
    let budgetAnalysisChartInstance = null;
    let budgetAnalysisChartType = 'bar';
    let lastYearModalMode = '1447h'; // '1447h' | 'prev-year'
    let fullBudgetDraftRows = [];
    let isUiMounted = false;

    function getBridge() {
        return window.SiyanatMiqaatBridge || null;
    }

    function isViewOnly() {
        const b = getBridge();
        return b && typeof b.isViewOnly === 'function' ? Boolean(b.isViewOnly()) : false;
    }

    function showToast(msg, isError = false) {
        const b = getBridge();
        if (b && typeof b.showToast === 'function') {
            b.showToast(msg, isError);
        } else {
            console.log(isError ? '[Miqaat Error]' : '[Miqaat]', msg);
        }
    }

    function getAllData() {
        const b = getBridge();
        let data = b && typeof b.getData === 'function' ? b.getData() : null;
        if (!data || typeof data !== 'object') data = {};
        if (!Array.isArray(data.budgetCategories)) data.budgetCategories = [];
        if (!data.years || typeof data.years !== 'object') data.years = {};
        if (!data.years[selectedHijriYear]) {
            data.years[selectedHijriYear] = createDefaultYearBucket(selectedHijriYear);
        } else {
            const yr = data.years[selectedHijriYear];
            if (!yr.venues || typeof yr.venues !== 'object') yr.venues = getSeedVenues();
            if (!Array.isArray(yr.venues.male)) yr.venues.male = [];
            if (!Array.isArray(yr.venues.female)) yr.venues.female = [];
            if (!Array.isArray(yr.timetable)) yr.timetable = [];
            if (!Array.isArray(yr.checklist)) yr.checklist = [];
            if (!Array.isArray(yr.eventsTehriri)) yr.eventsTehriri = [];
            if (!Array.isArray(yr.eventsOther)) yr.eventsOther = [];
            if (!Array.isArray(yr.budget)) yr.budget = [];
            if (!Array.isArray(yr.dailyEvents)) yr.dailyEvents = [];
        }
        return data;
    }

    function getYearData(year = selectedHijriYear) {
        const data = getAllData();
        if (!data.years[year]) {
            data.years[year] = createDefaultYearBucket(year);
        }
        return data.years[year];
    }

    async function persistData(toastMsg = '') {
        if (isViewOnly()) {
            showToast('View Only mode: You do not have editing rights for Miqaat.', true);
            return false;
        }
        const b = getBridge();
        const data = getAllData();
        if (b && typeof b.saveData === 'function') {
            await b.saveData(data);
        }
        if (toastMsg) showToast(toastMsg);
        return true;
    }

    function getAuthorizedUsers() {
        const b = getBridge();
        const rawUsers = b && typeof b.getUsersList === 'function' ? (b.getUsersList() || []) : [];
        return rawUsers
            .filter(u => {
                if (!u || !u.email) return false;
                if (u.role === 'Admin') return true;
                return Array.isArray(u.allowedModules) && u.allowedModules.includes('miqaat');
            })
            .map(u => ({
                name: (u.name || '').trim() || formatNameFromEmail(u.email),
                email: String(u.email).trim().toLowerCase(),
                role: u.role || 'User'
            }));
    }

    function getCurrentUserInfo() {
        const b = getBridge();
        const cur = b && typeof b.getCurrentUser === 'function' ? b.getCurrentUser() : null;
        if (!cur || !cur.email) return { name: '', email: '' };
        const email = String(cur.email).trim().toLowerCase();
        const matched = getAuthorizedUsers().find(u => u.email === email);
        return {
            name: matched ? matched.name : ((cur.displayName || '').trim() || formatNameFromEmail(email)),
            email
        };
    }

    function formatNameFromEmail(email) {
        const local = String(email || '').split('@')[0];
        return local
            .split(/[._-]+/)
            .filter(Boolean)
            .map(part => part.charAt(0).toUpperCase() + part.slice(1))
            .join(' ');
    }

    function escapeHtml(val) {
        return String(val === undefined || val === null ? '' : val)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function nl2br(val) {
        return escapeHtml(val).replace(/\n/g, '<br>');
    }

    function genId(prefix) {
        return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    }

    function formatINR(num) {
        const n = Number(num) || 0;
        return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    }

    function getLocalDateIso(offsetDays = 0) {
        const d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() + offsetDays);
        const yyyy = d.getFullYear();
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const dd = String(d.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
    }

    function formatDisplayDate(isoStr) {
        if (!isoStr) return '—';
        const parts = String(isoStr).split('-');
        if (parts.length !== 3) return isoStr;
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        if (isNaN(d.getTime())) return isoStr;
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${String(d.getDate()).padStart(2, '0')}-${months[d.getMonth()]}-${d.getFullYear()}`;
    }

    function getDayNameFromIso(isoStr) {
        if (!isoStr) return '';
        const parts = String(isoStr).split('-');
        if (parts.length !== 3) return '';
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        if (isNaN(d.getTime())) return '';
        return ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()];
    }

    function normalizeNameKey(str) {
        return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
    }

    function normalizeChecklistStatus(rawStatus) {
        const val = String(rawStatus || '').trim();
        if (val === 'Completed') return 'Completed';
        if (val === 'Order placed / Work Started' || val === 'In Progress' || val === 'Follow-up') {
            return 'Order placed / Work Started';
        }
        return 'Pending';
    }

    function getBudgetCategories(yr = getYearData(selectedHijriYear)) {
        const data = getAllData();
        const customCats = Array.isArray(data.budgetCategories) ? data.budgetCategories : [];
        const rowCats = (yr && Array.isArray(yr.budget) ? yr.budget : []).map(r => r.category);
        const seen = new Map();
        [...DEFAULT_BUDGET_CATEGORIES, ...customCats, ...rowCats].forEach(c => {
            const trimmed = String(c || '').trim();
            if (!trimmed) return;
            const key = trimmed.toLowerCase();
            if (!seen.has(key)) seen.set(key, trimmed);
        });
        return Array.from(seen.values()).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
    }

    function registerBudgetCategory(name) {
        const trimmed = String(name || '').trim();
        if (!trimmed) return '';
        const data = getAllData();
        if (!Array.isArray(data.budgetCategories)) data.budgetCategories = [];
        const existing = getBudgetCategories().find(c => c.toLowerCase() === trimmed.toLowerCase());
        if (existing) return existing;
        data.budgetCategories.push(trimmed);
        data.budgetCategories.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
        return trimmed;
    }

    function sortBudgetRows(rows) {
        return [...(rows || [])].sort((a, b) => {
            const catA = String(a.category || '').trim();
            const catB = String(b.category || '').trim();
            const cmp = catA.localeCompare(catB, undefined, { sensitivity: 'base' });
            if (cmp !== 0) return cmp;
            const itemA = String(a.itemDetails !== undefined ? a.itemDetails : (a.item || '')).trim();
            const itemB = String(b.itemDetails !== undefined ? b.itemDetails : (b.item || '')).trim();
            return itemA.localeCompare(itemB, undefined, { sensitivity: 'base' });
        });
    }

    function levenshteinDist(a, b) {
        const m = a.length, n = b.length;
        if (!m) return n;
        if (!n) return m;
        const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
        for (let j = 1; j <= n; j++) dp[0][j] = j;
        for (let i = 1; i <= m; i++) {
            for (let j = 1; j <= n; j++) {
                dp[i][j] = a[i - 1] === b[j - 1]
                    ? dp[i - 1][j - 1]
                    : 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
            }
        }
        return dp[m][n];
    }

    function matchTaskToUser(task, authUsers) {
        const taskEmail = String(task.assigneeEmail || '').trim().toLowerCase();
        if (taskEmail) {
            const byEmail = authUsers.find(u => u.email === taskEmail);
            if (byEmail) return byEmail.email;
        }
        const taskName = normalizeNameKey(task.assigneeName);
        if (taskName) {
            // 1. Exact display-name or email-derived name match
            const exact = authUsers.find(u =>
                normalizeNameKey(u.name) === taskName ||
                normalizeNameKey(formatNameFromEmail(u.email)) === taskName
            );
            if (exact) return exact.email;

            // 2. Partial substring match
            const partial = authUsers.find(u => {
                const uName = normalizeNameKey(u.name);
                const eName = normalizeNameKey(formatNameFromEmail(u.email));
                return (uName && (uName.includes(taskName) || taskName.includes(uName))) ||
                       (eName && (eName.includes(taskName) || taskName.includes(eName)));
            });
            if (partial) return partial.email;

            // 3. Spelling-tolerant match (handles variants like Abduttayeb/Abduttayyeb, Huzaifa/Huzefa)
            const tParts = taskName.split(' ').filter(Boolean);
            const fuzzy = authUsers.find(u => {
                const candidates = [normalizeNameKey(u.name), normalizeNameKey(formatNameFromEmail(u.email))].filter(Boolean);
                return candidates.some(cand => {
                    if (levenshteinDist(cand, taskName) <= 2) return true;
                    const cParts = cand.split(' ').filter(Boolean);
                    if (tParts.length >= 2 && cParts.length >= 2) {
                        const sameLast = levenshteinDist(tParts[tParts.length - 1], cParts[cParts.length - 1]) <= 1;
                        const closeFirst = levenshteinDist(tParts[0], cParts[0]) <= 2;
                        return sameLast && closeFirst;
                    }
                    return false;
                });
            });
            if (fuzzy) return fuzzy.email;
        }
        return '__unassigned__';
    }

    function resolveChecklistTaskUserName(task, authUsers) {
        const matchedEmail = matchTaskToUser(task, authUsers);
        if (matchedEmail !== '__unassigned__') {
            const u = authUsers.find(user => user.email === matchedEmail);
            if (u && u.name) return u.name;
        }
        return (task.assigneeName || '').trim() || 'Unassigned';
    }

    // =========================================================================
    // STYLES & STATIC SHELL MOUNTING
    // =========================================================================

    function injectMiqaatStyles() {
        if (document.getElementById('miqaat-module-styles')) return;
        const style = document.createElement('style');
        style.id = 'miqaat-module-styles';
        style.textContent = `
            @keyframes miqaatFlashGlow {
                0%, 100% {
                    box-shadow: 0 0 0 0 rgba(245, 158, 11, 0.55), 0 10px 25px -5px rgba(220, 38, 38, 0.25);
                    border-color: #f59e0b;
                }
                50% {
                    box-shadow: 0 0 0 6px rgba(239, 68, 68, 0.28), 0 14px 30px -5px rgba(245, 158, 11, 0.45);
                    border-color: #ef4444;
                }
            }
            .miqaat-flash-banner {
                animation: miqaatFlashGlow 1.9s ease-in-out infinite;
            }
            .miqaat-subtab-btn.active {
                background-color: #065f46;
                color: #ffffff;
                border-color: #064e3b;
                box-shadow: 0 2px 6px rgba(6, 95, 70, 0.25);
            }
            .miqaat-subtab-btn:not(.active) {
                background-color: #ffffff;
                color: #065f46;
                border-color: #d1fae5;
            }
            .miqaat-subtab-btn:not(.active):hover {
                background-color: #ecfdf5;
                border-color: #6ee7b7;
            }
            .miqaat-excel-grid input,
            .miqaat-excel-grid select {
                border: 1px solid #cbd5e1;
                border-radius: 4px;
                padding: 5px 7px;
                font-size: 12px;
                width: 100%;
                background: #ffffff;
            }
            .miqaat-excel-grid input:focus,
            .miqaat-excel-grid select:focus {
                outline: none;
                border-color: #059669;
                box-shadow: 0 0 0 2px rgba(5, 150, 105, 0.2);
                background: #f0fdf4;
            }
            body.view-only-mode .miqaat-edit-only {
                display: none !important;
            }
            @media (min-width: 769px) {
                #miqaatChecklistOverviewModal > div,
                #miqaatLastYearModal > div,
                #miqaatFullBudgetModal > div,
                body.pwa-mode #miqaatChecklistOverviewModal > div,
                body.pwa-mode #miqaatLastYearModal > div,
                body.pwa-mode #miqaatFullBudgetModal > div {
                    width: 98vw !important;
                    max-width: 98vw !important;
                    padding: 0 !important;
                }
                body.pwa-mode #miqaatIntimationModal > div {
                    max-width: 46rem !important;
                    padding: 0 !important;
                }
            }
        `;
        document.head.appendChild(style);
    }

    function ensureUiMounted() {
        const container = document.getElementById('module-miqaat');
        if (!container) return false;
        injectMiqaatStyles();

        if (!isUiMounted || !container.querySelector('#miqaatRootShell')) {
            container.innerHTML = `
                <div id="miqaatRootShell" class="space-y-5">
                    <!-- Global Module Header & Hijri Year Filter -->
                    <div class="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white rounded-xl shadow-md p-4 sm:p-5 border border-emerald-700">
                        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                            <div class="flex items-center space-x-3">
                                <div class="w-11 h-11 rounded-xl bg-amber-400/20 border border-amber-300/40 flex items-center justify-center shrink-0">
                                    <i class="fa-solid fa-mosque text-amber-300 text-xl"></i>
                                </div>
                                <div>
                                    <h2 class="text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2">
                                        <span>Miqaat Operations</span>
                                        <span id="miqaatHeaderYearPill" class="text-xs font-extrabold bg-amber-400 text-emerald-950 px-2.5 py-0.5 rounded-full shadow-sm">1448H</span>
                                    </h2>
                                    <p class="text-xs sm:text-sm text-emerald-200">Imtehaan Venues, Timetable, Team Checklists, Miqaat Events, Budget &amp; Aqa Maula Daily Events</p>
                                </div>
                            </div>
                            <div class="flex flex-wrap items-center gap-2.5">
                                <div class="flex items-center bg-emerald-950/60 border border-emerald-600 rounded-lg px-3 py-1.5">
                                    <label for="miqaatHijriYearSelect" class="text-xs font-bold text-amber-300 uppercase tracking-wider mr-2">
                                        <i class="fa-solid fa-calendar-days mr-1"></i>Hijri Year:
                                    </label>
                                    <select id="miqaatHijriYearSelect" class="bg-emerald-900 text-white text-sm font-extrabold rounded px-2 py-1 border border-emerald-500 focus:outline-none focus:ring-2 focus:ring-amber-400 cursor-pointer">
                                        ${HIJRI_YEARS.map(y => `<option value="${y}" ${y === selectedHijriYear ? 'selected' : ''}>${y}H</option>`).join('')}
                                    </select>
                                </div>
                            </div>
                        </div>

                        <!-- 5 Sub-Navigation Tabs (2-per-row compact grid on mobile, inline flex on desktop) -->
                        <div class="mt-3 pt-3 border-t border-emerald-700/70 grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 sm:gap-2" id="miqaatSubTabsBar">
                            <button type="button" data-subtab="dashboard" class="miqaat-subtab-btn active px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-sm font-bold border transition flex items-center justify-center sm:justify-start space-x-1.5 sm:space-x-2">
                                <i class="fa-solid fa-gauge-high shrink-0"></i>
                                <span class="whitespace-normal break-words text-center sm:text-left leading-tight">Dashboard</span>
                                <span id="miqaatSubBadge-dashboard" class="hidden ml-1 bg-red-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border border-red-200 leading-none"></span>
                            </button>
                            <button type="button" data-subtab="checklist" class="miqaat-subtab-btn px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-sm font-bold border transition flex items-center justify-center sm:justify-start space-x-1.5 sm:space-x-2">
                                <i class="fa-solid fa-list-check shrink-0"></i>
                                <span class="whitespace-normal break-words text-center sm:text-left leading-tight">Work Checklist</span>
                                <span id="miqaatSubBadge-checklist" class="hidden ml-1 bg-red-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border border-red-200 leading-none"></span>
                            </button>
                            <button type="button" data-subtab="events-details" class="miqaat-subtab-btn px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-sm font-bold border transition flex items-center justify-center sm:justify-start space-x-1.5 sm:space-x-2">
                                <i class="fa-solid fa-clipboard-list shrink-0"></i>
                                <span class="whitespace-normal break-words text-center sm:text-left leading-tight">Miqaat Events Details</span>
                                <span id="miqaatSubBadge-events-details" class="hidden ml-1 bg-red-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border border-red-200 leading-none"></span>
                            </button>
                            <button type="button" data-subtab="budget" class="miqaat-subtab-btn px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-sm font-bold border transition flex items-center justify-center sm:justify-start space-x-1.5 sm:space-x-2">
                                <i class="fa-solid fa-indian-rupee-sign shrink-0"></i>
                                <span class="whitespace-normal break-words text-center sm:text-left leading-tight">Imtehan Budget</span>
                                <span id="miqaatSubBadge-budget" class="hidden ml-1 bg-red-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border border-red-200 leading-none"></span>
                            </button>
                            <button type="button" data-subtab="daily-events" class="miqaat-subtab-btn col-span-2 sm:col-span-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-lg text-[11px] sm:text-sm font-bold border transition flex items-center justify-center sm:justify-start space-x-1.5 sm:space-x-2">
                                <i class="fa-solid fa-star-and-crescent shrink-0"></i>
                                <span class="whitespace-normal break-words text-center sm:text-left leading-tight">Aqa Maula – Daily Events</span>
                                <span id="miqaatSubBadge-daily-events" class="hidden ml-1 bg-red-600 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-full border border-red-200 leading-none"></span>
                            </button>
                        </div>
                    </div>

                    <!-- Dynamic Tab Content Container -->
                    <div id="miqaatTabContent" class="space-y-6"></div>
                </div>
            `;

            // Bind Hijri Year selector
            const yearSel = container.querySelector('#miqaatHijriYearSelect');
            if (yearSel) {
                yearSel.addEventListener('change', (e) => {
                    selectedHijriYear = e.target.value || DEFAULT_HIJRI_YEAR;
                    const pill = document.getElementById('miqaatHeaderYearPill');
                    if (pill) pill.textContent = `${selectedHijriYear}H`;
                    renderActiveTab();
                });
            }

            // Bind Sub-Navigation tabs
            container.querySelectorAll('.miqaat-subtab-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    activeSubTab = btn.getAttribute('data-subtab');
                    updateSubTabButtonStyles();
                    renderActiveTab();
                    openSubHeaderIntimationsIfAny(activeSubTab);
                });
            });

            ensureModalsMounted();
            isUiMounted = true;
        }

        return true;
    }

    function updateSubTabButtonStyles() {
        const container = document.getElementById('module-miqaat');
        if (!container) return;
        container.querySelectorAll('.miqaat-subtab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-subtab') === activeSubTab);
        });
    }

    function ensureModalsMounted() {
        if (document.getElementById('miqaatModalsRoot')) return;
        const root = document.createElement('div');
        root.id = 'miqaatModalsRoot';
        root.innerHTML = `
            <!-- Generic Form Modal (Venue / Timetable / Checklist / Event Details / Budget Row / Category / Daily Event) -->
            <div id="miqaatFormModal" class="fixed inset-0 bg-black/60 backdrop-blur-xs hidden z-[60] flex items-center justify-center p-3 sm:p-4">
                <div class="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden border border-emerald-200">
                    <div class="bg-emerald-900 text-white px-5 py-3.5 flex items-center justify-between">
                        <h3 id="miqaatFormModalTitle" class="text-base sm:text-lg font-bold flex items-center gap-2"></h3>
                        <button type="button" onclick="window.MiqaatModule.closeModal('miqaatFormModal')" class="text-emerald-200 hover:text-white text-xl leading-none px-2">&times;</button>
                    </div>
                    <form id="miqaatFormModalForm" class="p-5 overflow-y-auto space-y-4">
                        <div id="miqaatFormModalBody" class="space-y-3.5"></div>
                        <div class="pt-3 border-t border-gray-200 flex justify-end gap-2">
                            <button type="button" onclick="window.MiqaatModule.closeModal('miqaatFormModal')" class="px-4 py-2 rounded-lg text-sm font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200">Cancel</button>
                            <button type="submit" class="px-5 py-2 rounded-lg text-sm font-bold bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm">
                                <i class="fa-solid fa-floppy-disk mr-1.5"></i>Save
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <!-- Work Checklist Overview Modal (Triggered by clicking KPI cards) -->
            <div id="miqaatChecklistOverviewModal" class="fixed inset-0 bg-black/65 backdrop-blur-xs hidden z-50 flex items-center justify-center p-1 sm:p-2">
                <div class="bg-white rounded-2xl shadow-2xl w-[98vw] max-w-none max-h-[94vh] flex flex-col overflow-hidden border-2 border-emerald-700">
                    <div class="bg-emerald-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 id="miqaatChecklistOverviewTitle" class="text-base sm:text-lg font-bold flex items-center gap-2"></h3>
                            <p id="miqaatChecklistOverviewSubtitle" class="text-xs text-emerald-200"></p>
                        </div>
                        <button type="button" onclick="window.MiqaatModule.closeModal('miqaatChecklistOverviewModal')" class="text-emerald-200 hover:text-white text-2xl leading-none px-2">&times;</button>
                    </div>
                    <div class="px-4 py-3 bg-gray-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
                        <div class="relative flex-1 min-w-[200px] max-w-md">
                            <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                            <input type="text" id="miqaatChecklistOverviewSearchInput" placeholder="Search user, category, task..."
                                oninput="window.MiqaatModule.setChecklistOverviewSearch(this.value)"
                                class="w-full pl-8 pr-3 py-1.5 text-xs sm:text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500">
                        </div>
                        <div class="flex items-center gap-2.5">
                            <span id="miqaatChecklistOverviewCountBadge" class="text-xs font-extrabold bg-emerald-100 text-emerald-900 border border-emerald-300 px-3 py-1 rounded-full">0 Tasks</span>
                            <button type="button" id="miqaatChecklistOverviewAddBtn" onclick="window.MiqaatModule.openChecklistModal()" class="miqaat-edit-only px-3.5 py-1.5 rounded-lg text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm flex items-center gap-1.5">
                                <i class="fa-solid fa-plus"></i><span>Add Task</span>
                            </button>
                        </div>
                    </div>
                    <div id="miqaatChecklistOverviewBody" class="p-3 sm:p-4 overflow-auto flex-1"></div>
                    <div class="bg-gray-50 px-5 py-3 border-t border-gray-200 flex justify-end">
                        <button type="button" onclick="window.MiqaatModule.closeModal('miqaatChecklistOverviewModal')" class="px-4 py-2 rounded-lg text-sm font-semibold bg-gray-200 text-gray-700 hover:bg-gray-300">Close</button>
                    </div>
                </div>
            </div>

            <!-- Wide Excel-Style Full Budget Editor Modal -->
            <div id="miqaatFullBudgetModal" class="fixed inset-0 bg-black/65 backdrop-blur-xs hidden z-50 flex items-center justify-center p-2 sm:p-4">
                <div class="bg-white rounded-2xl shadow-2xl w-full max-w-7xl max-h-[92vh] flex flex-col overflow-hidden border-2 border-emerald-700">
                    <div class="bg-emerald-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 class="text-base sm:text-lg font-bold flex items-center gap-2">
                                <i class="fa-solid fa-table-cells text-amber-300"></i>
                                <span>Excel-Style Full Budget Editor (<span id="miqaatFullBudgetYearLabel">1448H</span>)</span>
                            </h3>
                            <p class="text-xs text-emerald-200">Edit all cells inline across all rows simultaneously, then click Save All. Rows auto-sort by Category on save.</p>
                        </div>
                        <button type="button" onclick="window.MiqaatModule.closeModal('miqaatFullBudgetModal')" class="text-emerald-200 hover:text-white text-2xl leading-none px-2">&times;</button>
                    </div>
                    <div class="p-3 sm:p-4 overflow-auto flex-1">
                        <table class="w-full text-xs border-collapse miqaat-excel-grid min-w-[980px]">
                            <thead>
                                <tr class="bg-emerald-50 text-emerald-950 border-y border-emerald-200 text-left">
                                    <th class="p-2 w-14 text-center">Sr No</th>
                                    <th class="p-2 w-52">Category</th>
                                    <th class="p-2 min-w-[220px]">Item Details</th>
                                    <th class="p-2 w-36 text-right">Amount (₹)</th>
                                    <th class="p-2 min-w-[180px]">Rate Details</th>
                                    <th class="p-2 min-w-[160px]">Remarks</th>
                                    <th class="p-2 w-12 text-center">Del</th>
                                    <th class="p-2 w-36">Added By</th>
                                </tr>
                            </thead>
                            <tbody id="miqaatFullBudgetGridBody"></tbody>
                        </table>
                        <div class="mt-3 flex flex-wrap items-center justify-between gap-3">
                            <button type="button" onclick="window.MiqaatModule.addFullBudgetDraftRow()" class="px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100">
                                <i class="fa-solid fa-plus mr-1"></i>Add Row
                            </button>
                            <div class="bg-amber-50 border border-amber-300 rounded-lg px-4 py-2 text-sm font-extrabold text-amber-950">
                                Live Grand Total: <span id="miqaatFullBudgetLiveTotal" class="text-emerald-900 ml-1">₹0</span>
                            </div>
                        </div>
                    </div>
                    <div class="bg-gray-50 px-5 py-3 border-t border-gray-200 flex justify-end gap-2">
                        <button type="button" onclick="window.MiqaatModule.closeModal('miqaatFullBudgetModal')" class="px-4 py-2 rounded-lg text-sm font-semibold bg-gray-200 text-gray-700 hover:bg-gray-300">Cancel</button>
                        <button type="button" onclick="window.MiqaatModule.saveFullBudgetGrid()" class="px-5 py-2 rounded-lg text-sm font-bold bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm">
                            <i class="fa-solid fa-check-double mr-1.5"></i>Save All
                        </button>
                    </div>
                </div>
            </div>

            <!-- Budget Analysis Chart Modal -->
            <div id="miqaatBudgetAnalysisModal" class="fixed inset-0 bg-black/65 backdrop-blur-xs hidden z-50 flex items-center justify-center p-3 sm:p-4">
                <div class="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-emerald-300">
                    <div class="bg-emerald-900 text-white px-5 py-3.5 flex items-center justify-between">
                        <h3 class="text-base sm:text-lg font-bold flex items-center gap-2">
                            <i class="fa-solid fa-chart-pie text-amber-300"></i>
                            <span>Imtehan Budget Analysis — Category Breakdown (<span id="miqaatAnalysisYearLabel">1448H</span>)</span>
                        </h3>
                        <button type="button" onclick="window.MiqaatModule.closeModal('miqaatBudgetAnalysisModal')" class="text-emerald-200 hover:text-white text-2xl leading-none px-2">&times;</button>
                    </div>
                    <div class="p-5 overflow-y-auto space-y-4">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                            <p class="text-xs sm:text-sm text-gray-600">Expenses grouped and summed by Category.</p>
                            <div class="inline-flex rounded-lg border border-emerald-300 overflow-hidden">
                                <button type="button" id="miqaatChartBtnBar" onclick="window.MiqaatModule.setBudgetChartType('bar')" class="px-3.5 py-1.5 text-xs font-bold bg-emerald-700 text-white">
                                    <i class="fa-solid fa-chart-column mr-1"></i>Bar Chart
                                </button>
                                <button type="button" id="miqaatChartBtnPie" onclick="window.MiqaatModule.setBudgetChartType('pie')" class="px-3.5 py-1.5 text-xs font-bold bg-white text-emerald-800 hover:bg-emerald-50">
                                    <i class="fa-solid fa-chart-pie mr-1"></i>Pie Chart
                                </button>
                            </div>
                        </div>
                        <div class="bg-gray-50 border border-gray-200 rounded-xl p-4 h-72 sm:h-80 flex items-center justify-center relative">
                            <canvas id="miqaatBudgetChartCanvas"></canvas>
                            <div id="miqaatBudgetChartEmpty" class="hidden text-center text-gray-500 text-sm">
                                <i class="fa-solid fa-chart-simple text-3xl text-gray-300 mb-2 block"></i>
                                Add budget rows to view category analytics.
                            </div>
                        </div>
                        <div id="miqaatBudgetCategorySummaryTable" class="overflow-x-auto"></div>
                        <div class="bg-emerald-900 text-white rounded-xl px-5 py-3.5 flex items-center justify-between shadow-sm">
                            <span class="text-sm sm:text-base font-bold uppercase tracking-wide">Total Budget Amount</span>
                            <span id="miqaatAnalysisGrandTotal" class="text-xl sm:text-2xl font-extrabold text-amber-300">₹0</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Last Year Events Reference Modal -->
            <div id="miqaatLastYearModal" class="fixed inset-0 bg-black/65 backdrop-blur-xs hidden z-50 flex items-center justify-center p-1 sm:p-2">
                <div class="bg-white rounded-2xl shadow-2xl w-[98vw] max-w-none max-h-[94vh] flex flex-col overflow-hidden border-2 border-emerald-700">
                    <div class="bg-emerald-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 class="text-base sm:text-lg font-bold flex items-center gap-2">
                                <i class="fa-solid fa-clock-rotate-left text-amber-300"></i>
                                <span>Last Year Events Reference</span>
                            </h3>
                            <p class="text-xs text-emerald-200">Quick planning reference from Imtehaan Tehriri 1447H Program List &amp; previous Hijri year logs</p>
                        </div>
                        <button type="button" onclick="window.MiqaatModule.closeModal('miqaatLastYearModal')" class="text-emerald-200 hover:text-white text-2xl leading-none px-2">&times;</button>
                    </div>
                    <div class="px-5 pt-3 border-b border-gray-200 flex gap-2 bg-gray-50" id="miqaatLastYearTabs"></div>
                    <div id="miqaatLastYearBody" class="p-4 sm:p-5 overflow-auto flex-1"></div>
                </div>
            </div>

            <!-- Miqaat Intimations Pop-Up Modal -->
            <div id="miqaatIntimationModal" class="fixed inset-0 bg-black/65 backdrop-blur-xs hidden z-[70] flex items-center justify-center p-3 sm:p-4">
                <div class="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden border-2 border-emerald-700">
                    <div class="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white px-5 py-3.5 flex items-center justify-between gap-2">
                        <div>
                            <h3 id="miqaatIntimationTitle" class="text-base sm:text-lg font-extrabold flex items-center gap-2">
                                <i class="fa-solid fa-bell text-amber-300"></i>
                                <span>Miqaat Intimation</span>
                            </h3>
                            <p id="miqaatIntimationSubtitle" class="text-xs text-emerald-200 mt-0.5"></p>
                        </div>
                        <button type="button" onclick="window.MiqaatModule.closeModal('miqaatIntimationModal')" class="text-emerald-200 hover:text-white text-2xl leading-none px-2">&times;</button>
                    </div>
                    <div id="miqaatIntimationBody" class="p-4 sm:p-5 overflow-y-auto space-y-3 flex-1 bg-gray-50"></div>
                    <div class="bg-white px-5 py-3 border-t border-gray-200 flex justify-end">
                        <button type="button" onclick="window.MiqaatModule.closeModal('miqaatIntimationModal')" class="px-5 py-2 rounded-lg text-sm font-bold bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm">
                            Acknowledge &amp; Close
                        </button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(root);
    }

    // =========================================================================
    // SUB-HEADER 1: DASHBOARD
    // =========================================================================

    function getMergedDailyEvents(yr) {
        const daily = Array.isArray(yr.dailyEvents) ? yr.dailyEvents : [];
        const tt = Array.isArray(yr.timetable) ? yr.timetable : [];
        const byDate = new Map();

        daily.forEach(ev => {
            const key = String(ev.englishDate || '').trim();
            if (key) byDate.set(key, ev);
        });

        let addedAny = false;
        tt.forEach(t => {
            const key = String(t.englishDate || '').trim();
            if (!key) return;
            if (byDate.has(key)) {
                const ev = byDate.get(key);
                if (!ev.hijriDate && t.hijriDate) ev.hijriDate = t.hijriDate;
                if (!ev.day && t.day) ev.day = t.day;
                if (ev.paper1 === undefined && t.paper1) ev.paper1 = t.paper1;
                if (ev.paper2 === undefined && t.paper2) ev.paper2 = t.paper2;
            } else {
                const synced = {
                    id: genId('dev'),
                    englishDate: key,
                    hijriDate: t.hijriDate || '',
                    day: t.day || getDayNameFromIso(key),
                    paper1: t.paper1 || '',
                    paper2: t.paper2 || '',
                    routeProgram: '',
                    dignitaryVisit: '',
                    nightProgram: '',
                    marolProg: '',
                    fromTimetableId: t.id
                };
                daily.push(synced);
                byDate.set(key, synced);
                addedAny = true;
            }
        });
        if (addedAny) yr.dailyEvents = daily;
        return daily;
    }

    function formatDailyEventBannerHtml(ev) {
        const parts = [];
        if (ev.paper1 || ev.paper2) {
            const papers = [ev.paper1 ? `Paper 1: ${ev.paper1}` : '', ev.paper2 ? `Paper 2: ${ev.paper2}` : ''].filter(Boolean).join(' | ');
            parts.push(`<div><span class="text-amber-300 uppercase text-[11px] font-extrabold">Exam:</span> ${escapeHtml(papers)}</div>`);
        }
        if (ev.routeProgram) parts.push(`<div><span class="text-orange-200 uppercase text-[11px] font-extrabold">Route Program:</span> ${nl2br(ev.routeProgram)}</div>`);
        if (ev.dignitaryVisit) parts.push(`<div><span class="text-sky-200 uppercase text-[11px] font-extrabold">Dignitary Visit:</span> ${nl2br(ev.dignitaryVisit)}</div>`);
        if (ev.nightProgram) parts.push(`<div><span class="text-yellow-200 uppercase text-[11px] font-extrabold">Night Program:</span> ${nl2br(ev.nightProgram)}</div>`);
        if (ev.marolProg) parts.push(`<div><span class="text-emerald-200 uppercase text-[11px] font-extrabold">Marol Prog:</span> ${escapeHtml(ev.marolProg)}</div>`);
        if (ev.events) parts.push(`<div>${nl2br(ev.events)}</div>`);
        return parts.length ? parts.join('<div class="my-1 border-t border-white/15"></div>') : '<span class="italic text-amber-100/80">Date scheduled (no program details added yet)</span>';
    }

    function getMatchingDailyEventsForDates(todayIso, tomorrowIso) {
        const yr = getYearData(selectedHijriYear);
        const list = getMergedDailyEvents(yr);
        const todayEvents = list.filter(ev => String(ev.englishDate || '').trim() === todayIso);
        const tomorrowEvents = list.filter(ev => String(ev.englishDate || '').trim() === tomorrowIso);
        return { todayEvents, tomorrowEvents };
    }

    function renderDashboardTab() {
        const yr = getYearData(selectedHijriYear);
        const todayIso = getLocalDateIso(0);
        const tomorrowIso = getLocalDateIso(1);
        const { todayEvents, tomorrowEvents } = getMatchingDailyEventsForDates(todayIso, tomorrowIso);
        const hasUpcoming = todayEvents.length > 0 || tomorrowEvents.length > 0;
        const readonly = isViewOnly();

        const maleVenues = yr.venues.male || [];
        const femaleVenues = yr.venues.female || [];
        const maleTotal = maleVenues.reduce((sum, v) => sum + (Number(v.studentCount) || 0), 0);
        const femaleTotal = femaleVenues.reduce((sum, v) => sum + (Number(v.studentCount) || 0), 0);
        const grandStudents = maleTotal + femaleTotal;

        const bannerHtml = hasUpcoming
            ? `
                <div class="miqaat-flash-banner rounded-xl border-2 border-amber-500 bg-gradient-to-r from-red-700 via-amber-600 to-red-700 text-white p-4 sm:p-5 shadow-lg">
                    <div class="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div class="flex items-center gap-2.5">
                            <span class="inline-flex items-center justify-center w-9 h-9 rounded-full bg-white/20 animate-bounce">
                                <i class="fa-solid fa-bullhorn text-amber-200 text-lg"></i>
                            </span>
                            <div>
                                <div class="text-[11px] font-extrabold uppercase tracking-widest text-amber-200">LIVE ALERT — AQA MAULA TUS DAILY EVENTS</div>
                                <h3 class="text-lg sm:text-xl font-extrabold">Today &amp; Tomorrow's Schedule</h3>
                            </div>
                        </div>
                        <button type="button" onclick="window.MiqaatModule.switchSubTab('daily-events')" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-white/20 hover:bg-white/30 text-white border border-white/30 transition">
                            Manage Daily Events <i class="fa-solid fa-arrow-right ml-1"></i>
                        </button>
                    </div>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div class="bg-black/25 rounded-xl p-3.5 border border-amber-300/50">
                            <div class="flex items-center justify-between mb-2">
                                <span class="text-xs font-extrabold uppercase tracking-wider bg-amber-400 text-red-950 px-2.5 py-0.5 rounded-full">TODAY • ${formatDisplayDate(todayIso)}</span>
                                <span class="text-xs font-semibold text-amber-100">${todayEvents[0]?.hijriDate ? escapeHtml(todayEvents[0].hijriDate) : getDayNameFromIso(todayIso)}</span>
                            </div>
                            ${todayEvents.length > 0
                                ? todayEvents.map(ev => `
                                    <div class="text-sm font-bold text-white leading-relaxed bg-white/10 rounded-lg p-2.5 mt-1.5 border border-white/15 space-y-1">
                                        ${formatDailyEventBannerHtml(ev)}
                                    </div>
                                `).join('')
                                : `<p class="text-xs text-amber-100/90 italic">No events recorded for today.</p>`
                            }
                        </div>
                        <div class="bg-black/25 rounded-xl p-3.5 border border-amber-300/50">
                            <div class="flex items-center justify-between mb-2">
                                <span class="text-xs font-extrabold uppercase tracking-wider bg-white text-red-900 px-2.5 py-0.5 rounded-full">TOMORROW • ${formatDisplayDate(tomorrowIso)}</span>
                                <span class="text-xs font-semibold text-amber-100">${tomorrowEvents[0]?.hijriDate ? escapeHtml(tomorrowEvents[0].hijriDate) : getDayNameFromIso(tomorrowIso)}</span>
                            </div>
                            ${tomorrowEvents.length > 0
                                ? tomorrowEvents.map(ev => `
                                    <div class="text-sm font-bold text-white leading-relaxed bg-white/10 rounded-lg p-2.5 mt-1.5 border border-white/15 space-y-1">
                                        ${formatDailyEventBannerHtml(ev)}
                                    </div>
                                `).join('')
                                : `<p class="text-xs text-amber-100/90 italic">No events recorded for tomorrow.</p>`
                            }
                        </div>
                    </div>
                </div>
            `
            : `
                <div class="rounded-xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div class="flex items-start gap-3">
                        <div class="w-10 h-10 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 shadow">
                            <i class="fa-solid fa-bell"></i>
                        </div>
                        <div>
                            <h3 class="text-sm sm:text-base font-extrabold text-amber-950">Aqa Maula TUS — Today (${formatDisplayDate(todayIso)}) &amp; Tomorrow (${formatDisplayDate(tomorrowIso)})</h3>
                            <p class="text-xs sm:text-sm text-amber-800">No events are currently scheduled for today or tomorrow in ${selectedHijriYear}H. Add entries in <strong>Aqa Maula – Daily Events</strong> and they will automatically highlight here.</p>
                        </div>
                    </div>
                    <button type="button" onclick="window.MiqaatModule.switchSubTab('daily-events')" class="px-3.5 py-2 rounded-lg text-xs font-bold bg-amber-600 text-white hover:bg-amber-700 shrink-0 shadow-sm">
                        <i class="fa-solid fa-plus mr-1"></i>Add Daily Events
                    </button>
                </div>
            `;

        const renderVenueList = (gender, items, headerColor, badgeColor) => `
            <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col">
                <div class="${headerColor} px-4 py-3 flex items-center justify-between">
                    <div class="flex items-center gap-2 text-white">
                        <i class="fa-solid ${gender === 'male' ? 'fa-person' : 'fa-person-dress'} text-lg"></i>
                        <h4 class="font-extrabold text-sm sm:text-base">Venues ${gender === 'male' ? 'Male' : 'Female'}</h4>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-xs font-extrabold ${badgeColor} px-2.5 py-0.5 rounded-full">
                            ${(gender === 'male' ? maleTotal : femaleTotal).toLocaleString('en-IN')} Students
                        </span>
                        ${!readonly ? `
                            <button type="button" onclick="window.MiqaatModule.openVenueModal('${gender}')" class="miqaat-edit-only bg-white/20 hover:bg-white/30 text-white text-xs font-bold px-2.5 py-1 rounded-lg transition">
                                <i class="fa-solid fa-plus mr-1"></i>Add
                            </button>
                        ` : ''}
                    </div>
                </div>
                <div class="overflow-x-auto flex-1">
                    <table class="w-full text-sm">
                        <thead class="bg-gray-50 text-xs uppercase text-gray-500 border-b border-gray-200">
                            <tr>
                                <th class="px-4 py-2.5 text-left w-10">#</th>
                                <th class="px-4 py-2.5 text-left">Venue Name</th>
                                <th class="px-4 py-2.5 text-right w-32">Student Count</th>
                                ${!readonly ? '<th class="px-3 py-2.5 text-center w-20 miqaat-edit-only">Actions</th>' : ''}
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            ${items.length === 0 ? `
                                <tr><td colspan="${readonly ? 3 : 4}" class="px-4 py-6 text-center text-gray-400 italic">No venues added yet.</td></tr>
                            ` : items.map((v, idx) => `
                                <tr class="hover:bg-emerald-50/40 transition">
                                    <td class="px-4 py-2.5 text-gray-500 font-semibold">${idx + 1}</td>
                                    <td class="px-4 py-2.5 font-semibold text-gray-800">${escapeHtml(v.name)}</td>
                                    <td class="px-4 py-2.5 text-right">
                                        ${!readonly ? `
                                            <input type="number" min="0" value="${Number(v.studentCount) || 0}"
                                                onchange="window.MiqaatModule.updateVenueCount('${gender}', '${v.id}', this.value)"
                                                class="w-24 text-right font-bold text-emerald-900 bg-emerald-50/70 border border-emerald-200 rounded-md px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-500">
                                        ` : `<span class="font-bold text-emerald-900">${(Number(v.studentCount) || 0).toLocaleString('en-IN')}</span>`}
                                    </td>
                                    ${!readonly ? `
                                        <td class="px-3 py-2.5 text-center miqaat-edit-only">
                                            <div class="inline-flex items-center gap-1">
                                                <button type="button" onclick="window.MiqaatModule.openVenueModal('${gender}', '${v.id}')" class="text-blue-600 hover:bg-blue-50 p-1.5 rounded" title="Edit Venue"><i class="fa-solid fa-pen-to-square"></i></button>
                                                <button type="button" onclick="window.MiqaatModule.deleteVenue('${gender}', '${v.id}')" class="text-red-600 hover:bg-red-50 p-1.5 rounded" title="Delete Venue"><i class="fa-solid fa-trash"></i></button>
                                            </div>
                                        </td>
                                    ` : ''}
                                </tr>
                            `).join('')}
                        </tbody>
                        <tfoot class="bg-gray-50 border-t-2 border-gray-200 font-extrabold text-gray-800">
                            <tr>
                                <td colspan="2" class="px-4 py-2.5 text-right text-xs uppercase tracking-wider">Subtotal (${items.length} Venues)</td>
                                <td class="px-4 py-2.5 text-right text-emerald-900">${(gender === 'male' ? maleTotal : femaleTotal).toLocaleString('en-IN')}</td>
                                ${!readonly ? '<td class="miqaat-edit-only"></td>' : ''}
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        `;

        const sortedTimetable = [...(yr.timetable || [])].sort((a, b) => String(a.englishDate || '').localeCompare(String(b.englishDate || '')));

        return `
            ${bannerHtml}

            <!-- Examination Timetable -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div class="bg-emerald-50 border-b border-emerald-200 px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h3 class="text-base sm:text-lg font-extrabold text-emerald-950 flex items-center gap-2">
                            <i class="fa-solid fa-calendar-week text-emerald-700"></i>
                            <span>Examination Timetable (${selectedHijriYear}H)</span>
                        </h3>
                        <p class="text-xs text-emerald-800">Supports single-paper days and dual-paper days (Morning &amp; Evening shifts) cleanly without overlap.</p>
                    </div>
                    ${!readonly ? `
                        <button type="button" onclick="window.MiqaatModule.openTimetableModal()" class="miqaat-edit-only px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm">
                            <i class="fa-solid fa-plus mr-1"></i>Add Exam Date
                        </button>
                    ` : ''}
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-sm">
                        <thead class="bg-emerald-900 text-white text-xs uppercase tracking-wider">
                            <tr>
                                <th class="px-4 py-3 text-left">English Date</th>
                                <th class="px-4 py-3 text-left">Hijri Date</th>
                                <th class="px-4 py-3 text-left">Day</th>
                                <th class="px-4 py-3 text-left">Paper 1 <span class="text-amber-300 font-normal">(Morning Shift)</span></th>
                                <th class="px-4 py-3 text-left">Paper 2 <span class="text-emerald-200 font-normal">(Evening Shift)</span></th>
                                <th class="px-4 py-3 text-left">Timings</th>
                                ${!readonly ? '<th class="px-3 py-3 text-center w-20 miqaat-edit-only">Actions</th>' : ''}
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-200">
                            ${sortedTimetable.length === 0 ? `
                                <tr>
                                    <td colspan="${readonly ? 6 : 7}" class="px-4 py-8 text-center text-gray-500">
                                        <i class="fa-solid fa-calendar-plus text-3xl text-gray-300 mb-2 block"></i>
                                        No examination timetable dates added for ${selectedHijriYear}H yet.
                                    </td>
                                </tr>
                            ` : sortedTimetable.map(row => {
                                const hasPaper1 = Boolean((row.paper1 || '').trim());
                                const hasPaper2 = Boolean((row.paper2 || '').trim());
                                const mTime = (row.morningTiming || '').trim();
                                const eTime = (row.eveningTiming || '').trim();
                                const fallbackTime = (row.timings || '').trim();
                                return `
                                    <tr class="hover:bg-emerald-50/40 transition align-top">
                                        <td class="px-4 py-3 font-bold text-gray-900 whitespace-nowrap">${formatDisplayDate(row.englishDate)}</td>
                                        <td class="px-4 py-3 font-semibold text-emerald-900 whitespace-nowrap">${escapeHtml(row.hijriDate || '—')}</td>
                                        <td class="px-4 py-3 text-gray-700 whitespace-nowrap">${escapeHtml(row.day || getDayNameFromIso(row.englishDate) || '—')}</td>
                                        <td class="px-4 py-3">
                                            ${hasPaper1 ? `
                                                <div class="font-semibold text-gray-900">${nl2br(row.paper1)}</div>
                                            ` : '<span class="text-gray-400 italic">—</span>'}
                                        </td>
                                        <td class="px-4 py-3">
                                            ${hasPaper2 ? `
                                                <div class="font-semibold text-gray-900">${nl2br(row.paper2)}</div>
                                            ` : '<span class="text-gray-400 italic">—</span>'}
                                        </td>
                                        <td class="px-4 py-3">
                                            <div class="space-y-1.5">
                                                ${mTime ? `
                                                    <div class="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-950 text-xs font-bold px-2.5 py-1 rounded-md">
                                                        <i class="fa-solid fa-sun text-amber-500"></i>
                                                        <span>Morning: ${escapeHtml(mTime)}</span>
                                                    </div>
                                                ` : ''}
                                                ${eTime ? `
                                                    <div class="inline-flex items-center gap-1.5 bg-indigo-50 border border-indigo-200 text-indigo-950 text-xs font-bold px-2.5 py-1 rounded-md">
                                                        <i class="fa-solid fa-moon text-indigo-500"></i>
                                                        <span>Evening: ${escapeHtml(eTime)}</span>
                                                    </div>
                                                ` : ''}
                                                ${(!mTime && !eTime) ? (fallbackTime ? `<span class="text-xs font-semibold text-gray-700">${escapeHtml(fallbackTime)}</span>` : '<span class="text-gray-400 italic">—</span>') : ''}
                                            </div>
                                        </td>
                                        ${!readonly ? `
                                            <td class="px-3 py-3 text-center whitespace-nowrap miqaat-edit-only">
                                                <button type="button" onclick="window.MiqaatModule.openTimetableModal('${row.id}')" class="text-blue-600 hover:bg-blue-50 p-1.5 rounded" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>
                                                <button type="button" onclick="window.MiqaatModule.deleteTimetableRow('${row.id}')" class="text-red-600 hover:bg-red-50 p-1.5 rounded" title="Delete"><i class="fa-solid fa-trash"></i></button>
                                            </td>
                                        ` : ''}
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Imtehaan Venues Summary -->
            <div class="space-y-3">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <h3 class="text-base sm:text-lg font-extrabold text-emerald-950 flex items-center gap-2">
                        <i class="fa-solid fa-building-columns text-emerald-700"></i>
                        <span>Imtehaan Venues Summary</span>
                    </h3>
                    <div class="flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span class="bg-blue-50 text-blue-900 border border-blue-200 px-3 py-1 rounded-full">Male: ${maleTotal.toLocaleString('en-IN')}</span>
                        <span class="bg-pink-50 text-pink-900 border border-pink-200 px-3 py-1 rounded-full">Female: ${femaleTotal.toLocaleString('en-IN')}</span>
                        <span class="bg-emerald-900 text-amber-300 px-3.5 py-1 rounded-full shadow-sm">Total Students: ${grandStudents.toLocaleString('en-IN')}</span>
                    </div>
                </div>
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    ${renderVenueList('male', maleVenues, 'bg-gradient-to-r from-blue-800 to-indigo-800', 'bg-blue-100 text-blue-950')}
                    ${renderVenueList('female', femaleVenues, 'bg-gradient-to-r from-rose-700 to-pink-700', 'bg-pink-100 text-pink-950')}
                </div>
            </div>
        `;
    }

    // =========================================================================
    // SUB-HEADER 2: WORK CHECKLIST
    // =========================================================================

    function getStatusBadgeClasses(status) {
        const norm = normalizeChecklistStatus(status);
        if (norm === 'Completed') return 'bg-emerald-100 text-emerald-900 border-emerald-300';
        if (norm === 'Order placed / Work Started') return 'bg-blue-100 text-blue-900 border-blue-300';
        return 'bg-amber-100 text-amber-950 border-amber-300';
    }

    function getPriorityBadgeClasses(priority) {
        if (priority === 'Urgent') return 'bg-red-100 text-red-900 border-red-300';
        if (priority === 'High') return 'bg-orange-100 text-orange-900 border-orange-300';
        if (priority === 'Medium') return 'bg-blue-50 text-blue-900 border-blue-200';
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }

    function renderChecklistTab() {
        const yr = getYearData(selectedHijriYear);
        const allTasks = yr.checklist || [];
        const authUsers = getAuthorizedUsers();
        const curUser = getCurrentUserInfo();
        const readonly = isViewOnly();

        // KPI counts (normalized to 3 statuses)
        const total = allTasks.length;
        const pending = allTasks.filter(t => normalizeChecklistStatus(t.status) === 'Pending').length;
        const started = allTasks.filter(t => normalizeChecklistStatus(t.status) === 'Order placed / Work Started').length;
        const completed = allTasks.filter(t => normalizeChecklistStatus(t.status) === 'Completed').length;
        const completionRate = total > 0 ? ((completed / total) * 100).toFixed(1) : '0.0';

        // Filter tasks
        const q = checklistSearch.trim().toLowerCase();
        const filteredTasks = allTasks.filter(t => {
            const normStatus = normalizeChecklistStatus(t.status);
            if (checklistStatusFilter && normStatus !== checklistStatusFilter) return false;
            if (checklistPriorityFilter && t.priority !== checklistPriorityFilter) return false;
            if (q) {
                const hay = `${t.category} ${t.description} ${t.assigneeName} ${t.collaborators} ${t.quantitySpecs}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        // Sort authorized users so currently logged-in user is ALWAYS pinned to the very top
        const sortedUsers = [...authUsers].sort((a, b) => {
            if (a.email === curUser.email) return -1;
            if (b.email === curUser.email) return 1;
            return a.name.localeCompare(b.name);
        });

        // Group tasks by authorized user email
        const tasksByUser = new Map();
        sortedUsers.forEach(u => tasksByUser.set(u.email, []));
        const unassignedByName = new Map();

        filteredTasks.forEach(task => {
            const matchedEmail = matchTaskToUser(task, authUsers);
            if (matchedEmail !== '__unassigned__' && tasksByUser.has(matchedEmail)) {
                tasksByUser.get(matchedEmail).push(task);
            } else {
                const label = (task.assigneeName || 'Unassigned').trim() || 'Unassigned';
                if (!unassignedByName.has(label)) unassignedByName.set(label, []);
                unassignedByName.get(label).push(task);
            }
        });

        const renderUserTaskTable = (sectionTitle, sectionSubtitle, tasks, isPinnedSelf, targetUserEmail, isExternalAssignee = false) => `
            <div class="bg-white rounded-xl shadow-sm border ${isPinnedSelf ? 'border-emerald-500 ring-2 ring-emerald-200' : 'border-gray-200'} overflow-hidden">
                <div class="${isPinnedSelf ? 'bg-gradient-to-r from-emerald-800 to-teal-800 text-white' : (isExternalAssignee ? 'bg-amber-50 text-amber-950 border-b border-amber-200' : 'bg-gray-100 text-gray-900 border-b border-gray-200')} px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2.5">
                        <div class="w-8 h-8 rounded-full ${isPinnedSelf ? 'bg-amber-400 text-emerald-950' : 'bg-emerald-700 text-white'} flex items-center justify-center font-extrabold text-xs">
                            ${escapeHtml(sectionTitle.slice(0, 2).toUpperCase())}
                        </div>
                        <div>
                            <div class="flex items-center gap-2">
                                <h4 class="font-extrabold text-sm sm:text-base">${escapeHtml(sectionTitle)}</h4>
                                ${isPinnedSelf ? '<span class="text-[10px] font-extrabold uppercase bg-amber-400 text-emerald-950 px-2 py-0.5 rounded-full">Pinned • Your Checklist</span>' : ''}
                                ${isExternalAssignee ? '<span class="text-[10px] font-bold uppercase bg-amber-200 text-amber-950 px-2 py-0.5 rounded-full">Imported Assignee (Not Yet Mapped)</span>' : ''}
                            </div>
                            ${sectionSubtitle ? `<p class="text-[11px] ${isPinnedSelf ? 'text-emerald-200' : 'text-gray-500'}">${escapeHtml(sectionSubtitle)}</p>` : ''}
                        </div>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-xs font-bold px-2.5 py-1 rounded-full ${isPinnedSelf ? 'bg-white/15 text-white' : 'bg-white text-gray-700 border border-gray-300'}">
                            ${tasks.length} Task${tasks.length === 1 ? '' : 's'}
                        </span>
                        ${(!readonly && !isExternalAssignee) ? `
                            <button type="button" onclick="window.MiqaatModule.openChecklistModal(null, '${escapeHtml(targetUserEmail)}')" class="miqaat-edit-only px-2.5 py-1 rounded-lg text-xs font-bold ${isPinnedSelf ? 'bg-amber-400 text-emerald-950 hover:bg-amber-300' : 'bg-emerald-700 text-white hover:bg-emerald-800'}">
                                <i class="fa-solid fa-plus mr-1"></i>Add Task
                            </button>
                        ` : ''}
                    </div>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-xs sm:text-sm">
                        <thead class="bg-slate-800 text-white text-[11px] uppercase tracking-wider">
                            <tr>
                                <th class="px-3 py-2.5 text-center w-14">Sr No</th>
                                <th class="px-3 py-2.5 text-left w-40">Category / Area</th>
                                <th class="px-3 py-2.5 text-left min-w-[220px]">Task Description</th>
                                <th class="px-3 py-2.5 text-left w-44">Collaborators / Coordinators</th>
                                <th class="px-3 py-2.5 text-left w-36">Quantity / Specs</th>
                                <th class="px-3 py-2.5 text-center w-48">Status</th>
                                <th class="px-3 py-2.5 text-center w-28">Priority</th>
                                ${!readonly ? '<th class="px-3 py-2.5 text-left w-52 miqaat-edit-only">Reassign / Actions</th>' : ''}
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            ${tasks.length === 0 ? `
                                <tr><td colspan="${readonly ? 7 : 8}" class="px-4 py-5 text-center text-gray-400 italic">No tasks assigned under current filter.</td></tr>
                            ` : tasks.map((t, idx) => {
                                const normStatus = normalizeChecklistStatus(t.status);
                                return `
                                    <tr class="hover:bg-emerald-50/40 transition ${normStatus === 'Completed' ? 'bg-emerald-50/30' : ''}">
                                        <td class="px-3 py-2.5 text-center font-bold text-gray-600">${idx + 1}</td>
                                        <td class="px-3 py-2.5 font-semibold text-blue-950">${escapeHtml(t.category || '—')}</td>
                                        <td class="px-3 py-2.5 text-gray-900 ${normStatus === 'Completed' ? 'line-through text-gray-500' : 'font-medium'}">${nl2br(t.description)}</td>
                                        <td class="px-3 py-2.5 text-gray-600">${escapeHtml(t.collaborators || '—')}</td>
                                        <td class="px-3 py-2.5 text-gray-700">${escapeHtml(t.quantitySpecs || '—')}</td>
                                        <td class="px-3 py-2.5 text-center">
                                            ${!readonly ? `
                                                <select onchange="window.MiqaatModule.updateChecklistField('${t.id}', 'status', this.value)" class="text-xs font-bold rounded-full px-2.5 py-1 border cursor-pointer focus:outline-none ${getStatusBadgeClasses(normStatus)}">
                                                    ${CHECKLIST_STATUSES.map(st => `<option value="${escapeHtml(st)}" ${normStatus === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
                                                </select>
                                            ` : `<span class="text-xs font-bold rounded-full px-2.5 py-1 border ${getStatusBadgeClasses(normStatus)}">${escapeHtml(normStatus)}</span>`}
                                        </td>
                                        <td class="px-3 py-2.5 text-center">
                                            ${!readonly ? `
                                                <select onchange="window.MiqaatModule.updateChecklistField('${t.id}', 'priority', this.value)" class="text-xs font-bold rounded-full px-2.5 py-1 border cursor-pointer focus:outline-none ${getPriorityBadgeClasses(t.priority)}">
                                                    ${CHECKLIST_PRIORITIES.map(pr => `<option value="${pr}" ${t.priority === pr ? 'selected' : ''}>${pr}</option>`).join('')}
                                                </select>
                                            ` : `<span class="text-xs font-bold rounded-full px-2.5 py-1 border ${getPriorityBadgeClasses(t.priority)}">${escapeHtml(t.priority)}</span>`}
                                        </td>
                                        ${!readonly ? `
                                            <td class="px-3 py-2.5 miqaat-edit-only">
                                                <div class="flex items-center gap-1.5">
                                                    <select title="Reassign task to another authorized user"
                                                        onchange="if(this.value) window.MiqaatModule.reassignChecklistTask('${t.id}', this.value)"
                                                        class="text-xs border border-gray-300 rounded-md px-2 py-1 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 max-w-[140px]">
                                                        <option value="">Move to user...</option>
                                                        ${sortedUsers.map(u => `<option value="${escapeHtml(u.email)}" ${u.email === targetUserEmail ? 'disabled' : ''}>${escapeHtml(u.name)}</option>`).join('')}
                                                    </select>
                                                    <button type="button" onclick="window.MiqaatModule.openChecklistModal('${t.id}')" class="text-blue-600 hover:bg-blue-50 p-1.5 rounded" title="Edit Task"><i class="fa-solid fa-pen-to-square"></i></button>
                                                    <button type="button" onclick="window.MiqaatModule.deleteChecklistTask('${t.id}')" class="text-red-600 hover:bg-red-50 p-1.5 rounded" title="Delete Task"><i class="fa-solid fa-trash"></i></button>
                                                </div>
                                            </td>
                                        ` : ''}
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        return `
            <!-- Clickable KPI Overview Cards -->
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <button type="button" onclick="window.MiqaatModule.openChecklistOverviewModal('all')" class="bg-white rounded-xl border border-gray-200 hover:border-gray-400 hover:shadow-md p-3.5 text-center shadow-xs transition cursor-pointer group">
                    <div class="text-[11px] font-bold uppercase text-gray-500">Total Tasks</div>
                    <div class="text-2xl font-extrabold text-gray-900 mt-0.5">${total}</div>
                    <div class="text-[10px] font-semibold text-gray-400 group-hover:text-emerald-700 mt-1"><i class="fa-solid fa-list-ul mr-1"></i>Click to view all</div>
                </button>
                <button type="button" onclick="window.MiqaatModule.openChecklistOverviewModal('Pending')" class="bg-white rounded-xl border border-amber-200 hover:border-amber-400 hover:shadow-md p-3.5 text-center shadow-xs transition cursor-pointer group">
                    <div class="text-[11px] font-bold uppercase text-amber-700">Pending</div>
                    <div class="text-2xl font-extrabold text-amber-900 mt-0.5">${pending}</div>
                    <div class="text-[10px] font-semibold text-amber-500 group-hover:text-amber-700 mt-1"><i class="fa-solid fa-clock mr-1"></i>Click to view</div>
                </button>
                <button type="button" onclick="window.MiqaatModule.openChecklistOverviewModal('Order placed / Work Started')" class="bg-white rounded-xl border border-blue-200 hover:border-blue-400 hover:shadow-md p-3.5 text-center shadow-xs transition cursor-pointer group">
                    <div class="text-[11px] font-bold uppercase text-blue-600 leading-tight">Order placed / Work Started</div>
                    <div class="text-2xl font-extrabold text-blue-900 mt-0.5">${started}</div>
                    <div class="text-[10px] font-semibold text-blue-500 group-hover:text-blue-700 mt-1"><i class="fa-solid fa-spinner mr-1"></i>Click to view</div>
                </button>
                <button type="button" onclick="window.MiqaatModule.openChecklistOverviewModal('Completed')" class="bg-white rounded-xl border border-emerald-200 hover:border-emerald-400 hover:shadow-md p-3.5 text-center shadow-xs transition cursor-pointer group">
                    <div class="text-[11px] font-bold uppercase text-emerald-600">Completed</div>
                    <div class="text-2xl font-extrabold text-emerald-900 mt-0.5">${completed}</div>
                    <div class="text-[10px] font-semibold text-emerald-500 group-hover:text-emerald-700 mt-1"><i class="fa-solid fa-circle-check mr-1"></i>Click to view</div>
                </button>
                <div class="bg-emerald-900 rounded-xl border border-emerald-700 p-3.5 text-center shadow-xs col-span-2 sm:col-span-1 flex flex-col justify-center">
                    <div class="text-[11px] font-bold uppercase text-emerald-200">Completion Rate</div>
                    <div class="text-2xl font-extrabold text-amber-300 mt-0.5">${completionRate}%</div>
                </div>
            </div>

            <!-- Toolbar: Filters + Bulk Import + Add Task -->
            <div class="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                    <div class="relative flex-1 min-w-[180px] max-w-xs">
                        <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                        <input type="text" value="${escapeHtml(checklistSearch)}" placeholder="Search tasks, category, assignee..."
                            oninput="window.MiqaatModule.setChecklistFilter('search', this.value)"
                            class="w-full pl-8 pr-3 py-1.5 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500">
                    </div>
                    <select onchange="window.MiqaatModule.setChecklistFilter('status', this.value)" class="text-xs sm:text-sm border border-gray-300 rounded-lg px-2.5 py-1.5 bg-white">
                        <option value="">All Statuses</option>
                        ${CHECKLIST_STATUSES.map(st => `<option value="${escapeHtml(st)}" ${checklistStatusFilter === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
                    </select>
                    <select onchange="window.MiqaatModule.setChecklistFilter('priority', this.value)" class="text-xs sm:text-sm border border-gray-300 rounded-lg px-2.5 py-1.5 bg-white">
                        <option value="">All Priorities</option>
                        ${CHECKLIST_PRIORITIES.map(pr => `<option value="${pr}" ${checklistPriorityFilter === pr ? 'selected' : ''}>${pr}</option>`).join('')}
                    </select>
                </div>
                ${!readonly ? `
                    <div class="flex flex-wrap items-center gap-2 miqaat-edit-only">
                        <input type="file" id="miqaatChecklistImportInput" accept=".xlsx,.xls,.csv" class="hidden" onchange="window.MiqaatModule.handleChecklistImport(event)">
                        <button type="button" onclick="document.getElementById('miqaatChecklistImportInput').click()" class="px-3.5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm">
                            <i class="fa-solid fa-file-import mr-1.5"></i>Import
                        </button>
                        <button type="button" onclick="window.MiqaatModule.downloadChecklistTemplate()" class="px-3 py-2 rounded-lg text-xs font-bold bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300" title="Download Excel template matching the checklist structure">
                            <i class="fa-solid fa-download mr-1"></i>Template
                        </button>
                        <button type="button" onclick="window.MiqaatModule.openChecklistModal()" class="px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm">
                            <i class="fa-solid fa-plus mr-1"></i>Add Task
                        </button>
                    </div>
                ` : ''}
            </div>

            <!-- Authorized Users Sections (Current Logged-in User Pinned First) -->
            <div class="space-y-4">
                ${sortedUsers.map(u => renderUserTaskTable(
                    u.name,
                    u.role === 'Admin' ? 'Admin • Authorized Miqaat User' : 'Authorized Miqaat User',
                    sortChecklistTasks(tasksByUser.get(u.email) || []),
                    u.email === curUser.email,
                    u.email,
                    false
                )).join('')}

                ${Array.from(unassignedByName.entries()).map(([name, tasks]) => renderUserTaskTable(
                    name,
                    'Use the Reassign dropdown on any row to move tasks to an authorized portal user',
                    sortChecklistTasks(tasks),
                    false,
                    '',
                    true
                )).join('')}
            </div>
        `;
    }

    function openChecklistOverviewModal(mode = 'all') {
        ensureModalsMounted();
        checklistOverviewMode = mode || 'all';
        checklistOverviewSearch = '';
        const searchEl = document.getElementById('miqaatChecklistOverviewSearchInput');
        if (searchEl) searchEl.value = '';
        renderChecklistOverviewModalContent();
        document.getElementById('miqaatChecklistOverviewModal').classList.remove('hidden');
    }

    function setChecklistOverviewSearch(val) {
        checklistOverviewSearch = val || '';
        renderChecklistOverviewModalContent();
    }

    function renderChecklistOverviewModalContent() {
        const yr = getYearData(selectedHijriYear);
        const allTasks = yr.checklist || [];
        const authUsers = getAuthorizedUsers();
        const readonly = isViewOnly();

        const titleEl = document.getElementById('miqaatChecklistOverviewTitle');
        const subtitleEl = document.getElementById('miqaatChecklistOverviewSubtitle');
        const badgeEl = document.getElementById('miqaatChecklistOverviewCountBadge');
        const bodyEl = document.getElementById('miqaatChecklistOverviewBody');
        if (!titleEl || !bodyEl) return;

        const modeLabel = checklistOverviewMode === 'all' ? 'Total Tasks — Complete List' : `${checklistOverviewMode} Tasks`;
        titleEl.innerHTML = `<i class="fa-solid fa-list-check text-amber-300"></i> <span>${escapeHtml(modeLabel)} (${selectedHijriYear}H)</span>`;
        if (subtitleEl) {
            subtitleEl.textContent = checklistOverviewMode === 'all'
                ? 'Showing all checklist tasks across all users with User Name column.'
                : `Filtered by status: ${checklistOverviewMode}`;
        }

        const addBtnEl = document.getElementById('miqaatChecklistOverviewAddBtn');
        if (addBtnEl) {
            addBtnEl.classList.toggle('hidden', readonly);
        }

        const curUser = getCurrentUserInfo();
        const sortedUsers = [...authUsers].sort((a, b) => {
            if (a.email === curUser.email) return -1;
            if (b.email === curUser.email) return 1;
            return a.name.localeCompare(b.name);
        });

        const q = checklistOverviewSearch.trim().toLowerCase();
        const matchedTasks = sortChecklistTasks(allTasks.filter(t => {
            const normStatus = normalizeChecklistStatus(t.status);
            if (checklistOverviewMode !== 'all' && normStatus !== checklistOverviewMode) return false;
            if (q) {
                const userName = resolveChecklistTaskUserName(t, authUsers);
                const hay = `${userName} ${t.category} ${t.description} ${t.collaborators} ${t.quantitySpecs} ${normStatus} ${t.priority}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        }));

        if (badgeEl) {
            badgeEl.textContent = `${matchedTasks.length} Task${matchedTasks.length === 1 ? '' : 's'}`;
        }

        bodyEl.innerHTML = `
            <div class="overflow-x-auto border border-gray-200 rounded-xl">
                <table class="w-full text-xs sm:text-sm">
                    <thead class="bg-slate-800 text-white text-[11px] uppercase tracking-wider">
                        <tr>
                            <th class="px-3 py-2.5 text-center w-12">Sr No</th>
                            <th class="px-3 py-2.5 text-left w-44">User Name</th>
                            <th class="px-3 py-2.5 text-left w-40">Category / Area</th>
                            <th class="px-3 py-2.5 text-left min-w-[240px]">Task Description</th>
                            <th class="px-3 py-2.5 text-left w-44">Collaborators / Coordinators</th>
                            <th class="px-3 py-2.5 text-left w-36">Quantity / Specs</th>
                            <th class="px-3 py-2.5 text-center w-48">Status</th>
                            <th class="px-3 py-2.5 text-center w-28">Priority</th>
                            ${!readonly ? '<th class="px-3 py-2.5 text-left w-52 miqaat-edit-only">Reassign / Actions</th>' : ''}
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                        ${matchedTasks.length === 0 ? `
                            <tr>
                                <td colspan="${readonly ? 8 : 9}" class="px-4 py-8 text-center text-gray-400 italic">No tasks found for this filter.</td>
                            </tr>
                        ` : matchedTasks.map((t, idx) => {
                            const userName = resolveChecklistTaskUserName(t, authUsers);
                            const matchedEmail = matchTaskToUser(t, authUsers);
                            const normStatus = normalizeChecklistStatus(t.status);
                            const curPriority = t.priority || 'Medium';
                            return `
                                <tr class="hover:bg-emerald-50/40 transition ${normStatus === 'Completed' ? 'bg-emerald-50/30' : ''}">
                                    <td class="px-3 py-2.5 text-center font-bold text-gray-600">${idx + 1}</td>
                                    <td class="px-3 py-2.5 font-bold text-emerald-900 whitespace-nowrap">${escapeHtml(userName)}</td>
                                    <td class="px-3 py-2.5 font-semibold text-blue-950">${escapeHtml(t.category || '—')}</td>
                                    <td class="px-3 py-2.5 text-gray-900 ${normStatus === 'Completed' ? 'line-through text-gray-500' : 'font-medium'}">${nl2br(t.description)}</td>
                                    <td class="px-3 py-2.5 text-gray-600">${escapeHtml(t.collaborators || '—')}</td>
                                    <td class="px-3 py-2.5 text-gray-700">${escapeHtml(t.quantitySpecs || '—')}</td>
                                    <td class="px-3 py-2.5 text-center">
                                        ${!readonly ? `
                                            <select onchange="window.MiqaatModule.updateChecklistField('${t.id}', 'status', this.value)" class="text-xs font-bold rounded-full px-2.5 py-1 border cursor-pointer focus:outline-none ${getStatusBadgeClasses(normStatus)}">
                                                ${CHECKLIST_STATUSES.map(st => `<option value="${escapeHtml(st)}" ${normStatus === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
                                            </select>
                                        ` : `<span class="text-xs font-bold rounded-full px-2.5 py-1 border ${getStatusBadgeClasses(normStatus)}">${escapeHtml(normStatus)}</span>`}
                                    </td>
                                    <td class="px-3 py-2.5 text-center">
                                        ${!readonly ? `
                                            <select onchange="window.MiqaatModule.updateChecklistField('${t.id}', 'priority', this.value)" class="text-xs font-bold rounded-full px-2.5 py-1 border cursor-pointer focus:outline-none ${getPriorityBadgeClasses(curPriority)}">
                                                ${CHECKLIST_PRIORITIES.map(pr => `<option value="${pr}" ${curPriority === pr ? 'selected' : ''}>${pr}</option>`).join('')}
                                            </select>
                                        ` : `<span class="text-xs font-bold rounded-full px-2.5 py-1 border ${getPriorityBadgeClasses(curPriority)}">${escapeHtml(curPriority)}</span>`}
                                    </td>
                                    ${!readonly ? `
                                        <td class="px-3 py-2.5 miqaat-edit-only">
                                            <div class="flex items-center gap-1.5">
                                                <select title="Reassign task to another authorized user"
                                                    onchange="if(this.value) window.MiqaatModule.reassignChecklistTask('${t.id}', this.value)"
                                                    class="text-xs border border-gray-300 rounded-md px-2 py-1 bg-white text-gray-700 focus:outline-none focus:ring-1 focus:ring-emerald-500 max-w-[140px]">
                                                    <option value="">Move to user...</option>
                                                    ${sortedUsers.map(u => `<option value="${escapeHtml(u.email)}" ${u.email === matchedEmail ? 'disabled' : ''}>${escapeHtml(u.name)}</option>`).join('')}
                                                </select>
                                                <button type="button" onclick="window.MiqaatModule.openChecklistModal('${t.id}')" class="text-blue-600 hover:bg-blue-50 p-1.5 rounded" title="Edit Task"><i class="fa-solid fa-pen-to-square"></i></button>
                                                <button type="button" onclick="window.MiqaatModule.deleteChecklistTask('${t.id}')" class="text-red-600 hover:bg-red-50 p-1.5 rounded" title="Delete Task"><i class="fa-solid fa-trash"></i></button>
                                            </div>
                                        </td>
                                    ` : ''}
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            </div>
        `;
    }

    // =========================================================================
    // SUB-HEADER 3: MIQAAT EVENTS DETAILS (Tehriri Imtehan + Other Events)
    // =========================================================================

    function renderEventsDetailsTab() {
        const yr = getYearData(selectedHijriYear);
        const readonly = isViewOnly();
        const q = eventsDetailsSearch.trim().toLowerCase();

        const filterList = (arr) => (arr || []).filter(item => {
            if (!q) return true;
            return `${item.srNo} ${item.description} ${item.hastak} ${item.requirements} ${item.checklist} ${item.remarks}`.toLowerCase().includes(q);
        });

        const tehririRows = filterList(yr.eventsTehriri);
        const otherRows = filterList(yr.eventsOther);

        const renderEventSection = (sectionKey, title, subtitle, rows, accentClass) => `
            <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div class="${accentClass} px-4 py-3.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h3 class="text-base sm:text-lg font-extrabold text-white tracking-wide">${title}</h3>
                        <p class="text-xs text-white/80">${subtitle}</p>
                    </div>
                    ${!readonly ? `
                        <button type="button" onclick="window.MiqaatModule.openEventDetailModal('${sectionKey}')" class="miqaat-edit-only px-3.5 py-1.5 rounded-lg text-xs font-bold bg-amber-400 text-emerald-950 hover:bg-amber-300 shadow-sm">
                            <i class="fa-solid fa-plus mr-1"></i>Add Entry
                        </button>
                    ` : ''}
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-xs sm:text-sm border-collapse">
                        <thead class="bg-gray-100 text-gray-800 border-b border-gray-300 text-xs uppercase">
                            <tr>
                                <th class="px-3 py-2.5 text-center w-14 border-r border-gray-200">Sr No</th>
                                <th class="px-3 py-2.5 text-left min-w-[200px] border-r border-gray-200">Description</th>
                                <th class="px-3 py-2.5 text-left w-44 border-r border-gray-200">Hastak</th>
                                <th class="px-3 py-2.5 text-left min-w-[220px] border-r border-gray-200">Requirements</th>
                                <th class="px-3 py-2.5 text-left min-w-[200px] bg-yellow-100 text-yellow-950 border-r border-yellow-300">Checklist for work to be done</th>
                                <th class="px-3 py-2.5 text-center w-16 bg-yellow-100 text-yellow-950 border-r border-yellow-300">Done</th>
                                <th class="px-3 py-2.5 text-left w-40">Remarks</th>
                                ${!readonly ? '<th class="px-3 py-2.5 text-center w-20 miqaat-edit-only">Actions</th>' : ''}
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-200">
                            ${rows.length === 0 ? `
                                <tr><td colspan="${readonly ? 7 : 8}" class="px-4 py-6 text-center text-gray-400 italic">No entries found.</td></tr>
                            ` : rows.map((row, idx) => `
                                <tr class="hover:bg-emerald-50/30 transition align-top">
                                    <td class="px-3 py-2.5 text-center font-bold text-gray-700 border-r border-gray-200">${idx + 1}</td>
                                    <td class="px-3 py-2.5 font-semibold text-gray-900 border-r border-gray-200">${nl2br(row.description)}</td>
                                    <td class="px-3 py-2.5 text-gray-700 border-r border-gray-200">${nl2br(row.hastak)}</td>
                                    <td class="px-3 py-2.5 text-gray-700 border-r border-gray-200">${nl2br(row.requirements)}</td>
                                    <td class="px-3 py-2.5 bg-yellow-50/80 text-gray-900 font-medium border-r border-yellow-200">${nl2br(row.checklist)}</td>
                                    <td class="px-3 py-2.5 text-center bg-yellow-50/80 border-r border-yellow-200">
                                        <input type="checkbox" ${row.done ? 'checked' : ''} ${readonly ? 'disabled' : ''}
                                            onchange="window.MiqaatModule.toggleEventDetailDone('${sectionKey}', '${row.id}', this.checked)"
                                            class="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer">
                                    </td>
                                    <td class="px-3 py-2.5 text-gray-700">${nl2br(row.remarks)}</td>
                                    ${!readonly ? `
                                        <td class="px-3 py-2.5 text-center whitespace-nowrap miqaat-edit-only">
                                            <button type="button" onclick="window.MiqaatModule.openEventDetailModal('${sectionKey}', '${row.id}')" class="text-blue-600 hover:bg-blue-50 p-1.5 rounded" title="Edit"><i class="fa-solid fa-pen-to-square"></i></button>
                                            <button type="button" onclick="window.MiqaatModule.deleteEventDetailRow('${sectionKey}', '${row.id}')" class="text-red-600 hover:bg-red-50 p-1.5 rounded" title="Delete"><i class="fa-solid fa-trash"></i></button>
                                        </td>
                                    ` : ''}
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        return `
            <div class="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div class="relative flex-1 min-w-[220px] max-w-md">
                    <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                    <input type="text" value="${escapeHtml(eventsDetailsSearch)}" placeholder="Search event description, hastak, requirements..."
                        oninput="window.MiqaatModule.setEventsDetailsSearch(this.value)"
                        class="w-full pl-8 pr-3 py-1.5 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500">
                </div>
                <div class="text-xs font-semibold text-gray-600">
                    Showing <strong>${tehririRows.length}</strong> Tehriri Imtehan &amp; <strong>${otherRows.length}</strong> Other Event entries for <strong>${selectedHijriYear}H</strong>
                </div>
            </div>

            ${renderEventSection('eventsTehriri', 'TEHRIRI IMTEHAN', 'Core examination hall & pathway arrangements', tehririRows, 'bg-gradient-to-r from-emerald-900 to-teal-800')}
            ${renderEventSection('eventsOther', 'OTHER EVENTS DURING IMTEHAN', 'Namaaz, Urus, Ziyafat, Olda Zafaf, Vajebaat Bethak, Dignitaries & Programs', otherRows, 'bg-gradient-to-r from-slate-800 to-emerald-900')}
        `;
    }

    // =========================================================================
    // SUB-HEADER 4: IMTEHAN BUDGET
    // =========================================================================

    function computeRowAmount(row) {
        const amt = Number(row.amount);
        return isNaN(amt) ? 0 : amt;
    }

    function renderBudgetTab() {
        const yr = getYearData(selectedHijriYear);
        const rows = sortBudgetRows(yr.budget || []);
        const readonly = isViewOnly();

        const categories = getBudgetCategories(yr);
        const q = budgetSearch.trim().toLowerCase();
        const filtered = rows.filter(r => {
            if (budgetCategoryFilter && r.category !== budgetCategoryFilter) return false;
            if (q) {
                const hay = `${r.category} ${r.itemDetails || r.item || ''} ${r.rateDetails || ''} ${r.remarks || ''} ${r.addedBy || ''}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        const grandTotalAll = rows.reduce((sum, r) => sum + computeRowAmount(r), 0);
        const filteredTotal = filtered.reduce((sum, r) => sum + computeRowAmount(r), 0);

        // Category-wise breakdown (alphabetically sorted)
        const byCat = new Map();
        rows.forEach(r => {
            const cat = String(r.category || 'Uncategorized').trim() || 'Uncategorized';
            const prev = byCat.get(cat) || { amount: 0, count: 0 };
            prev.amount += computeRowAmount(r);
            prev.count += 1;
            byCat.set(cat, prev);
        });
        const categoryBreakdown = Array.from(byCat.entries())
            .sort((a, b) => a[0].localeCompare(b[0], undefined, { sensitivity: 'base' }));

        return `
            <!-- Budget Overview Card with Total Amount & Category-Wise Breakdown -->
            <div class="bg-white rounded-xl border border-emerald-200 shadow-sm overflow-hidden">
                <div class="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <div class="text-[11px] font-bold uppercase tracking-wider text-emerald-200">Budget Overview (${selectedHijriYear}H)</div>
                        <div class="text-2xl sm:text-3xl font-extrabold text-amber-300 mt-0.5">${formatINR(grandTotalAll)}</div>
                        <div class="text-xs text-emerald-100 mt-0.5">${rows.length} Item${rows.length === 1 ? '' : 's'} across ${categoryBreakdown.length} Categor${categoryBreakdown.length === 1 ? 'y' : 'ies'}</div>
                    </div>
                    ${budgetCategoryFilter ? `
                        <button type="button" onclick="window.MiqaatModule.setBudgetFilter('category', '')" class="px-3 py-1.5 rounded-lg text-xs font-bold bg-amber-400 text-emerald-950 hover:bg-amber-300 shadow-sm">
                            <i class="fa-solid fa-filter-circle-xmark mr-1"></i>Clear Filter (${escapeHtml(budgetCategoryFilter)})
                        </button>
                    ` : ''}
                </div>
                <div class="p-4">
                    <div class="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5 flex items-center justify-between">
                        <span>Category-Wise Breakdown (Alphabetical)</span>
                        <span class="text-[11px] font-normal text-gray-400">Click any category to filter</span>
                    </div>
                    ${categoryBreakdown.length === 0 ? `
                        <p class="text-xs text-gray-400 italic">No budget items recorded yet for ${selectedHijriYear}H.</p>
                    ` : `
                        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                            ${categoryBreakdown.map(([cat, info]) => {
                                const pct = grandTotalAll > 0 ? ((info.amount / grandTotalAll) * 100).toFixed(1) : '0.0';
                                const isActive = budgetCategoryFilter === cat;
                                return `
                                    <button type="button" data-category="${escapeHtml(cat)}" onclick="window.MiqaatModule.toggleBudgetCategoryFilter(this.dataset.category)"
                                        class="text-left rounded-lg border p-2.5 transition cursor-pointer ${isActive ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-200' : 'bg-gray-50/70 border-gray-200 hover:border-emerald-300 hover:bg-emerald-50/40'}">
                                        <div class="text-xs font-bold text-gray-800 truncate" title="${escapeHtml(cat)}">${escapeHtml(cat)}</div>
                                        <div class="text-sm sm:text-base font-extrabold text-emerald-900 mt-0.5">${formatINR(info.amount)}</div>
                                        <div class="text-[11px] text-gray-500 mt-0.5">${info.count} item${info.count === 1 ? '' : 's'} • ${pct}%</div>
                                    </button>
                                `;
                            }).join('')}
                        </div>
                    `}
                </div>
            </div>

            <!-- Toolbar: Search, Category Filter, Add Category, Analysis, Full Editor, Add Row -->
            <div class="bg-white rounded-xl border border-gray-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div class="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                    <div class="relative flex-1 min-w-[180px] max-w-xs">
                        <i class="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-xs"></i>
                        <input type="text" value="${escapeHtml(budgetSearch)}" placeholder="Search item, category, rate, user..."
                            oninput="window.MiqaatModule.setBudgetFilter('search', this.value)"
                            class="w-full pl-8 pr-3 py-1.5 text-xs sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500">
                    </div>
                    <select onchange="window.MiqaatModule.setBudgetFilter('category', this.value)" class="text-xs sm:text-sm border border-gray-300 rounded-lg px-2.5 py-1.5 bg-white">
                        <option value="">All Categories</option>
                        ${categories.map(c => `<option value="${escapeHtml(c)}" ${budgetCategoryFilter === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
                    </select>
                    ${!readonly ? `
                        <button type="button" onclick="window.MiqaatModule.openAddBudgetCategoryModal()" class="miqaat-edit-only px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100">
                            <i class="fa-solid fa-folder-plus mr-1"></i>Add Category
                        </button>
                    ` : ''}
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" onclick="window.MiqaatModule.openBudgetAnalysisModal()" class="px-3.5 py-2 rounded-lg text-xs font-bold bg-amber-500 text-emerald-950 hover:bg-amber-400 shadow-sm">
                        <i class="fa-solid fa-chart-pie mr-1.5"></i>Analysis
                    </button>
                    ${!readonly ? `
                        <button type="button" onclick="window.MiqaatModule.openFullBudgetModal()" class="miqaat-edit-only px-3.5 py-2 rounded-lg text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm">
                            <i class="fa-solid fa-table-cells mr-1.5"></i>Edit Full Table
                        </button>
                        <button type="button" onclick="window.MiqaatModule.openBudgetRowModal()" class="miqaat-edit-only px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm">
                            <i class="fa-solid fa-plus mr-1"></i>Add Row
                        </button>
                    ` : ''}
                </div>
            </div>

            <!-- Budget Table -->
            <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div class="bg-emerald-900 text-white px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 class="font-extrabold text-sm sm:text-base flex items-center gap-2">
                        <i class="fa-solid fa-indian-rupee-sign text-amber-300"></i>
                        <span>Imtehan Budget (${selectedHijriYear}H)</span>
                    </h3>
                    <span class="text-xs font-extrabold bg-amber-400 text-emerald-950 px-3 py-1 rounded-full">
                        Grand Total: ${formatINR(grandTotalAll)}
                    </span>
                </div>
                <div class="overflow-x-auto">
                    <table class="w-full text-xs sm:text-sm">
                        <thead class="bg-gray-100 text-gray-700 text-xs uppercase border-b border-gray-200">
                            <tr>
                                <th class="px-3 py-3 text-center w-16">Sr No</th>
                                <th class="px-3 py-3 text-left w-52">Category</th>
                                <th class="px-3 py-3 text-left min-w-[220px]">Item Details</th>
                                <th class="px-3 py-3 text-right w-36">Amount (₹)</th>
                                <th class="px-3 py-3 text-left min-w-[180px]">Rate Details</th>
                                <th class="px-3 py-3 text-left min-w-[160px]">Remarks</th>
                                ${!readonly ? '<th class="px-3 py-3 text-center w-24 miqaat-edit-only">Actions</th>' : ''}
                                <th class="px-3 py-3 text-left w-40">Added By</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-100">
                            ${filtered.length === 0 ? `
                                <tr>
                                    <td colspan="${readonly ? 7 : 8}" class="px-4 py-8 text-center text-gray-500">
                                        <i class="fa-solid fa-receipt text-3xl text-gray-300 mb-2 block"></i>
                                        No budget items yet for ${selectedHijriYear}H. Use <strong>Add Row</strong> or <strong>Edit Full Table</strong> to enter budget items.
                                    </td>
                                </tr>
                            ` : filtered.map((r, idx) => {
                                const amt = computeRowAmount(r);
                                const itemText = r.itemDetails !== undefined ? r.itemDetails : (r.item || '');
                                const addedByName = (r.addedBy || '').trim();
                                return `
                                    <tr class="hover:bg-emerald-50/40 transition">
                                        <td class="px-3 py-2.5 text-center font-bold text-gray-500">${idx + 1}</td>
                                        <td class="px-3 py-2.5">
                                            ${!readonly ? `
                                                <select onchange="window.MiqaatModule.updateBudgetCategory('${r.id}', this.value)"
                                                    class="text-xs font-bold bg-emerald-50 text-emerald-900 border border-emerald-200 rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer w-full">
                                                    ${categories.map(c => `<option value="${escapeHtml(c)}" ${r.category === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
                                                </select>
                                            ` : `<span class="inline-block bg-emerald-50 text-emerald-900 border border-emerald-200 px-2 py-0.5 rounded-md text-xs font-bold">${escapeHtml(r.category || categories[0] || 'HR')}</span>`}
                                        </td>
                                        <td class="px-3 py-2.5 font-semibold text-gray-900">${nl2br(itemText || '—')}</td>
                                        <td class="px-3 py-2.5 text-right font-extrabold text-emerald-900 whitespace-nowrap">${formatINR(amt)}</td>
                                        <td class="px-3 py-2.5 text-gray-700">${nl2br(r.rateDetails || '—')}</td>
                                        <td class="px-3 py-2.5 text-gray-600">${nl2br(r.remarks || '—')}</td>
                                        ${!readonly ? `
                                            <td class="px-3 py-2.5 text-center whitespace-nowrap miqaat-edit-only">
                                                <button type="button" onclick="window.MiqaatModule.openBudgetRowModal('${r.id}')" class="text-blue-600 hover:bg-blue-50 px-2 py-1 rounded text-xs font-bold" title="Edit Row"><i class="fa-solid fa-pen-to-square mr-1"></i>Edit</button>
                                                <button type="button" onclick="window.MiqaatModule.deleteBudgetRow('${r.id}')" class="text-red-600 hover:bg-red-50 p-1.5 rounded" title="Delete"><i class="fa-solid fa-trash"></i></button>
                                            </td>
                                        ` : ''}
                                        <td class="px-3 py-2.5 text-gray-700 whitespace-nowrap">
                                            ${addedByName
                                                ? `<span class="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-800"><i class="fa-solid fa-user text-emerald-600 text-[10px]"></i>${escapeHtml(addedByName)}</span>`
                                                : '<span class="text-gray-400">—</span>'}
                                        </td>
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                        <tfoot class="bg-emerald-50 border-t-2 border-emerald-300">
                            <tr>
                                <td colspan="3" class="px-4 py-3 text-right font-extrabold text-emerald-950 uppercase tracking-wider">
                                    ${(budgetSearch || budgetCategoryFilter) ? 'Filtered Subtotal' : 'Grand Total'}
                                </td>
                                <td class="px-3 py-3 text-right text-base sm:text-lg font-extrabold text-emerald-900 whitespace-nowrap">${formatINR(filteredTotal)}</td>
                                <td colspan="${readonly ? 3 : 4}"></td>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
        `;
    }

    // =========================================================================
    // SUB-HEADER 5: AQA MAULA – DAILY EVENTS
    // =========================================================================

    function renderDailyEventsTab() {
        const yr = getYearData(selectedHijriYear);
        const readonly = isViewOnly();
        const todayIso = getLocalDateIso(0);
        const tomorrowIso = getLocalDateIso(1);
        const merged = getMergedDailyEvents(yr);
        const sorted = [...merged].sort((a, b) => String(a.englishDate || '9999-99-99').localeCompare(String(b.englishDate || '9999-99-99')));

        return `
            <div class="bg-white rounded-xl border border-gray-200 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 class="text-base sm:text-lg font-extrabold text-emerald-950 flex items-center gap-2">
                        <i class="fa-solid fa-star-and-crescent text-amber-500"></i>
                        <span>Aqa Maula TUS – Daily Events (${selectedHijriYear}H)</span>
                    </h3>
                    <p class="text-xs text-gray-600">Exam dates (English Date, Hijri Date, Day, Paper 1 &amp; Paper 2) auto-reflect here. Today (${formatDisplayDate(todayIso)}) &amp; Tomorrow (${formatDisplayDate(tomorrowIso)}) flash on the Dashboard.</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" onclick="window.MiqaatModule.openLastYearEventsModal()" class="px-3.5 py-2 rounded-lg text-xs font-bold bg-amber-500 text-emerald-950 hover:bg-amber-400 shadow-sm">
                        <i class="fa-solid fa-clock-rotate-left mr-1.5"></i>Last Year Events
                    </button>
                    ${!readonly ? `
                        <button type="button" onclick="window.MiqaatModule.openDailyEventModal()" class="miqaat-edit-only px-3.5 py-2 rounded-lg text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800 shadow-sm">
                            <i class="fa-solid fa-plus mr-1"></i>Add Date
                        </button>
                    ` : ''}
                </div>
            </div>

            <div class="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div class="overflow-x-auto">
                    <table class="w-full text-xs sm:text-sm border-collapse">
                        <thead>
                            <tr class="text-left text-xs font-extrabold uppercase tracking-wider border-b border-gray-300">
                                <th class="px-3 py-3 bg-emerald-900 text-white border-r border-emerald-800 whitespace-nowrap">English Date</th>
                                <th class="px-3 py-3 bg-emerald-900 text-white border-r border-emerald-800 whitespace-nowrap">Hijri Date</th>
                                <th class="px-3 py-3 bg-emerald-900 text-white border-r border-emerald-800 whitespace-nowrap">Day</th>
                                <th class="px-3 py-3 bg-teal-900 text-amber-200 border-r border-teal-800 min-w-[120px]">Paper 1</th>
                                <th class="px-3 py-3 bg-teal-900 text-emerald-200 border-r border-teal-800 min-w-[120px]">Paper 2</th>
                                <th class="px-3 py-3 bg-orange-200 text-gray-900 border-r border-orange-300 min-w-[170px]">Route Program</th>
                                <th class="px-3 py-3 bg-blue-300 text-gray-900 border-r border-blue-400 min-w-[170px]">Dignitary Visit</th>
                                <th class="px-3 py-3 bg-yellow-200 text-gray-900 border-r border-yellow-300 min-w-[220px]">Night Program Details</th>
                                <th class="px-3 py-3 bg-blue-300 text-gray-900 border-r border-blue-400 whitespace-nowrap">Marol Prog (Q/M/Z)</th>
                                ${!readonly ? '<th class="px-3 py-3 bg-emerald-900 text-white text-center w-20 miqaat-edit-only">Actions</th>' : ''}
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-200">
                            ${sorted.length === 0 ? `
                                <tr>
                                    <td colspan="${readonly ? 9 : 10}" class="px-4 py-8 text-center text-gray-500">
                                        <i class="fa-solid fa-calendar-day text-3xl text-gray-300 mb-2 block"></i>
                                        No dates yet for ${selectedHijriYear}H. Add an Exam Date in Dashboard or click <strong>Add Date</strong> above.
                                    </td>
                                </tr>
                            ` : sorted.map(ev => {
                                const isToday = ev.englishDate && ev.englishDate === todayIso;
                                const isTomorrow = ev.englishDate && ev.englishDate === tomorrowIso;
                                const nightText = ev.nightProgram || ev.events || '';
                                return `
                                    <tr class="align-top transition ${isToday ? 'ring-2 ring-inset ring-red-500' : (isTomorrow ? 'ring-2 ring-inset ring-amber-400' : 'hover:bg-emerald-50/30')}">
                                        <td class="px-3 py-2.5 font-bold text-gray-900 bg-white border-r border-gray-200 whitespace-nowrap">
                                            <div>${ev.englishDate ? formatDisplayDate(ev.englishDate) : '—'}</div>
                                            ${isToday ? '<span class="inline-block mt-1 text-[10px] font-extrabold uppercase bg-red-600 text-white px-2 py-0.5 rounded-full">TODAY</span>' : ''}
                                            ${isTomorrow ? '<span class="inline-block mt-1 text-[10px] font-extrabold uppercase bg-amber-500 text-emerald-950 px-2 py-0.5 rounded-full">TOMORROW</span>' : ''}
                                        </td>
                                        <td class="px-3 py-2.5 font-semibold text-emerald-900 bg-white border-r border-gray-200 whitespace-nowrap">${escapeHtml(ev.hijriDate || '—')}</td>
                                        <td class="px-3 py-2.5 text-gray-700 bg-white border-r border-gray-200 whitespace-nowrap">${escapeHtml(ev.day || getDayNameFromIso(ev.englishDate) || '—')}</td>
                                        <td class="px-3 py-2.5 text-gray-900 font-medium bg-emerald-50/40 border-r border-gray-200">${ev.paper1 ? nl2br(ev.paper1) : '<span class="text-gray-400">—</span>'}</td>
                                        <td class="px-3 py-2.5 text-gray-900 font-medium bg-emerald-50/40 border-r border-gray-200">${ev.paper2 ? nl2br(ev.paper2) : '<span class="text-gray-400">—</span>'}</td>
                                        <td class="px-3 py-2.5 bg-orange-50/80 text-gray-900 border-r border-orange-200">${ev.routeProgram ? nl2br(ev.routeProgram) : '<span class="text-gray-400">—</span>'}</td>
                                        <td class="px-3 py-2.5 bg-blue-50/80 text-gray-900 border-r border-blue-200">${ev.dignitaryVisit ? nl2br(ev.dignitaryVisit) : '<span class="text-gray-400">—</span>'}</td>
                                        <td class="px-3 py-2.5 bg-yellow-50/80 text-gray-900 border-r border-yellow-200">${nightText ? nl2br(nightText) : '<span class="text-gray-400">—</span>'}</td>
                                        <td class="px-3 py-2.5 bg-blue-50/80 font-semibold text-center text-gray-900 border-r border-blue-200 whitespace-nowrap">${escapeHtml(ev.marolProg || '—')}</td>
                                        ${!readonly ? `
                                            <td class="px-3 py-2.5 text-center whitespace-nowrap bg-white miqaat-edit-only">
                                                <button type="button" onclick="window.MiqaatModule.openDailyEventModal('${ev.id}')" class="text-blue-600 hover:bg-blue-50 p-1.5 rounded" title="Edit Date / Events"><i class="fa-solid fa-pen-to-square"></i></button>
                                                <button type="button" onclick="window.MiqaatModule.deleteDailyEvent('${ev.id}')" class="text-red-600 hover:bg-red-50 p-1.5 rounded" title="Delete"><i class="fa-solid fa-trash"></i></button>
                                            </td>
                                        ` : ''}
                                    </tr>
                                `;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    // =========================================================================
    // MASTER RENDERER
    // =========================================================================

    function renderActiveTab() {
        if (!ensureUiMounted()) return;
        updateSubTabButtonStyles();
        const target = document.getElementById('miqaatTabContent');
        if (!target) return;

        const yearSel = document.getElementById('miqaatHijriYearSelect');
        if (yearSel && yearSel.value !== selectedHijriYear) yearSel.value = selectedHijriYear;
        const pill = document.getElementById('miqaatHeaderYearPill');
        if (pill) pill.textContent = `${selectedHijriYear}H`;

        if (activeSubTab === 'dashboard') {
            target.innerHTML = renderDashboardTab();
        } else if (activeSubTab === 'checklist') {
            target.innerHTML = renderChecklistTab();
            const overviewModal = document.getElementById('miqaatChecklistOverviewModal');
            if (overviewModal && !overviewModal.classList.contains('hidden')) {
                renderChecklistOverviewModalContent();
            }
        } else if (activeSubTab === 'events-details') {
            target.innerHTML = renderEventsDetailsTab();
        } else if (activeSubTab === 'budget') {
            target.innerHTML = renderBudgetTab();
        } else if (activeSubTab === 'daily-events') {
            target.innerHTML = renderDailyEventsTab();
        }
    }

    // =========================================================================
    // MODAL & CRUD ACTIONS
    // =========================================================================

    function openFormModal(titleHtml, bodyHtml, onSubmit) {
        ensureModalsMounted();
        const modal = document.getElementById('miqaatFormModal');
        const titleEl = document.getElementById('miqaatFormModalTitle');
        const bodyEl = document.getElementById('miqaatFormModalBody');
        const formEl = document.getElementById('miqaatFormModalForm');
        titleEl.innerHTML = titleHtml;
        bodyEl.innerHTML = bodyHtml;
        formEl.onsubmit = async (e) => {
            e.preventDefault();
            const ok = await onSubmit(formEl);
            if (ok !== false) modal.classList.add('hidden');
        };
        modal.classList.remove('hidden');
    }

    function closeModal(id) {
        document.getElementById(id)?.classList.add('hidden');
    }

    // --- Venues CRUD ---
    function openVenueModal(gender, venueId = null) {
        if (isViewOnly()) return;
        const yr = getYearData(selectedHijriYear);
        const list = yr.venues[gender] || [];
        const existing = venueId ? list.find(v => v.id === venueId) : null;
        openFormModal(
            `<i class="fa-solid fa-building-columns text-amber-300"></i> ${existing ? 'Edit' : 'Add'} ${gender === 'male' ? 'Male' : 'Female'} Venue`,
            `
                <div>
                    <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Venue Name *</label>
                    <input type="text" name="name" required value="${escapeHtml(existing?.name || '')}" class="w-full p-2.5 border border-gray-300 rounded-lg text-sm">
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Student Count</label>
                    <input type="number" name="studentCount" min="0" value="${Number(existing?.studentCount) || 0}" class="w-full p-2.5 border border-gray-300 rounded-lg text-sm">
                </div>
            `,
            async (form) => {
                const name = form.name.value.trim();
                const studentCount = Math.max(0, Number(form.studentCount.value) || 0);
                if (!name) return false;
                if (existing) {
                    existing.name = name;
                    existing.studentCount = studentCount;
                } else {
                    yr.venues[gender].push({ id: genId('v_' + gender), name, studentCount });
                }
                await persistData(existing ? 'Venue updated.' : 'Venue added.');
                await recordMiqaatIntimation({
                    subHeader: 'dashboard',
                    actionType: existing ? 'venue-updated' : 'venue-added',
                    recipientScope: 'all',
                    detailText: `${existing ? 'Updated' : 'Added'} ${gender === 'male' ? 'Male' : 'Female'} venue "${form.name.value.trim()}" (${selectedHijriYear}H)`
                });
                renderActiveTab();
            }
        );
    }

    async function updateVenueCount(gender, venueId, val) {
        if (isViewOnly()) return;
        const yr = getYearData(selectedHijriYear);
        const v = (yr.venues[gender] || []).find(item => item.id === venueId);
        if (!v) return;
        v.studentCount = Math.max(0, Number(val) || 0);
        await persistData('Venue student count updated.');
        await recordMiqaatIntimation({
            subHeader: 'dashboard',
            actionType: 'venue-updated',
            recipientScope: 'all',
            detailText: `Updated student count for venue "${v.name}" to ${v.count} (${selectedHijriYear}H)`
        });
        renderActiveTab();
    }

    async function deleteVenue(gender, venueId) {
        if (isViewOnly() || !confirm('Remove this venue from the list?')) return;
        const yr = getYearData(selectedHijriYear);
        yr.venues[gender] = (yr.venues[gender] || []).filter(v => v.id !== venueId);
        await persistData('Venue removed.');
        renderActiveTab();
    }

    // --- Timetable CRUD ---
    function openTimetableModal(rowId = null) {
        if (isViewOnly()) return;
        const yr = getYearData(selectedHijriYear);
        const existing = rowId ? yr.timetable.find(r => r.id === rowId) : null;
        openFormModal(
            `<i class="fa-solid fa-calendar-week text-amber-300"></i> ${existing ? 'Edit' : 'Add'} Examination Timetable Entry`,
            `
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">English Date *</label>
                        <input type="date" name="englishDate" required value="${escapeHtml(existing?.englishDate || '')}" class="w-full p-2 border border-gray-300 rounded-lg text-sm"
                            onchange="const d=this.value; if(d){ const dt=new Date(d+'T00:00:00'); this.form.day.value=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][dt.getDay()]||''; }">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Hijri Date *</label>
                        <input type="text" name="hijriDate" required placeholder="e.g. 6 Rajab 1448" value="${escapeHtml(existing?.hijriDate || '')}" class="w-full p-2 border border-gray-300 rounded-lg text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Day</label>
                        <input type="text" name="day" placeholder="Auto-filled" value="${escapeHtml(existing?.day || '')}" class="w-full p-2 border border-gray-300 rounded-lg text-sm">
                    </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-amber-50/70 p-3 rounded-lg border border-amber-200">
                    <div>
                        <label class="block text-xs font-bold text-amber-950 uppercase mb-1"><i class="fa-solid fa-sun text-amber-500 mr-1"></i>Paper 1 (Morning Shift)</label>
                        <input type="text" name="paper1" placeholder="Subject / Paper 1" value="${escapeHtml(existing?.paper1 || '')}" class="w-full p-2 border border-amber-300 rounded-lg text-sm bg-white">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-amber-950 uppercase mb-1">Morning Timing</label>
                        <input type="text" name="morningTiming" placeholder="e.g. 8:30 AM – 11:30 AM" value="${escapeHtml(existing?.morningTiming || '')}" class="w-full p-2 border border-amber-300 rounded-lg text-sm bg-white">
                    </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-indigo-50/70 p-3 rounded-lg border border-indigo-200">
                    <div>
                        <label class="block text-xs font-bold text-indigo-950 uppercase mb-1"><i class="fa-solid fa-moon text-indigo-500 mr-1"></i>Paper 2 (Evening Shift — Optional)</label>
                        <input type="text" name="paper2" placeholder="Leave blank if single paper" value="${escapeHtml(existing?.paper2 || '')}" class="w-full p-2 border border-indigo-300 rounded-lg text-sm bg-white">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-indigo-950 uppercase mb-1">Evening Timing</label>
                        <input type="text" name="eveningTiming" placeholder="e.g. 2:30 PM – 5:30 PM" value="${escapeHtml(existing?.eveningTiming || '')}" class="w-full p-2 border border-indigo-300 rounded-lg text-sm bg-white">
                    </div>
                </div>
            `,
            async (form) => {
                const payload = {
                    id: existing ? existing.id : genId('tt'),
                    englishDate: form.englishDate.value.trim(),
                    hijriDate: form.hijriDate.value.trim(),
                    day: form.day.value.trim() || getDayNameFromIso(form.englishDate.value.trim()),
                    paper1: form.paper1.value.trim(),
                    morningTiming: form.morningTiming.value.trim(),
                    paper2: form.paper2.value.trim(),
                    eveningTiming: form.eveningTiming.value.trim()
                };
                const prevDate = existing ? String(existing.englishDate || '').trim() : '';
                if (existing) {
                    Object.assign(existing, payload);
                } else {
                    yr.timetable.push(payload);
                }

                // Auto-reflect exam date, Hijri date, Day, Paper 1 & Paper 2 into Aqa Maula – Daily Events
                if (!Array.isArray(yr.dailyEvents)) yr.dailyEvents = [];
                let linkedDaily = yr.dailyEvents.find(d =>
                    (d.fromTimetableId && d.fromTimetableId === payload.id) ||
                    (payload.englishDate && String(d.englishDate || '').trim() === payload.englishDate) ||
                    (prevDate && String(d.englishDate || '').trim() === prevDate)
                );
                if (linkedDaily) {
                    linkedDaily.englishDate = payload.englishDate;
                    linkedDaily.hijriDate = payload.hijriDate;
                    linkedDaily.day = payload.day;
                    linkedDaily.paper1 = payload.paper1;
                    linkedDaily.paper2 = payload.paper2;
                    linkedDaily.fromTimetableId = payload.id;
                } else if (payload.englishDate || payload.hijriDate) {
                    yr.dailyEvents.push({
                        id: genId('dev'),
                        englishDate: payload.englishDate,
                        hijriDate: payload.hijriDate,
                        day: payload.day,
                        paper1: payload.paper1,
                        paper2: payload.paper2,
                        routeProgram: '',
                        dignitaryVisit: '',
                        nightProgram: '',
                        marolProg: '',
                        fromTimetableId: payload.id
                    });
                }

                await persistData(existing ? 'Timetable & Daily Events updated.' : 'Exam date added & reflected in Daily Events.');
                await recordMiqaatIntimation({
                    subHeader: 'dashboard',
                    actionType: existing ? 'timetable-updated' : 'timetable-added',
                    recipientScope: 'all',
                    detailText: `${existing ? 'Updated' : 'Added'} Imtehaan Timetable entry for ${form.englishDate.value || form.hijriDate.value} (${selectedHijriYear}H)`
                });
                renderActiveTab();
            }
        );
    }

    async function deleteTimetableRow(rowId) {
        if (isViewOnly() || !confirm('Delete this examination timetable entry?')) return;
        const yr = getYearData(selectedHijriYear);
        yr.timetable = yr.timetable.filter(r => r.id !== rowId);
        await persistData('Timetable entry deleted.');
        renderActiveTab();
    }

    // --- Checklist CRUD & Bulk Import ---
    function openChecklistModal(taskId = null, prefillUserEmail = '') {
        if (isViewOnly()) return;
        const yr = getYearData(selectedHijriYear);
        const existing = taskId ? yr.checklist.find(t => t.id === taskId) : null;
        const authUsers = getAuthorizedUsers();
        const curUser = getCurrentUserInfo();
        const defaultEmail = existing
            ? matchTaskToUser(existing, authUsers)
            : (prefillUserEmail || curUser.email || (authUsers[0]?.email || ''));
        const existingStatus = existing ? normalizeChecklistStatus(existing.status) : 'Pending';

        openFormModal(
            `<i class="fa-solid fa-list-check text-amber-300"></i> ${existing ? 'Edit' : 'Add'} Checklist Task`,
            `
                <div>
                    <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Category / Area *</label>
                    <input type="text" name="category" required placeholder="e.g. Seating & Furniture" value="${escapeHtml(existing?.category || '')}" class="w-full p-2 border border-gray-300 rounded-lg text-sm">
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Task Description *</label>
                    <textarea name="description" rows="2" required class="w-full p-2 border border-gray-300 rounded-lg text-sm">${escapeHtml(existing?.description || '')}</textarea>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Assigned User *</label>
                        <select name="assigneeEmail" required class="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white">
                            ${authUsers.map(u => `<option value="${escapeHtml(u.email)}" ${u.email === defaultEmail ? 'selected' : ''}>${escapeHtml(u.name)}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Collaborators / Coordinators</label>
                        <input type="text" name="collaborators" value="${escapeHtml(existing?.collaborators || '')}" class="w-full p-2 border border-gray-300 rounded-lg text-sm">
                    </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Quantity / Specs</label>
                        <input type="text" name="quantitySpecs" value="${escapeHtml(existing?.quantitySpecs || '')}" class="w-full p-2 border border-gray-300 rounded-lg text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Status</label>
                        <select name="status" class="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white">
                            ${CHECKLIST_STATUSES.map(st => `<option value="${escapeHtml(st)}" ${existingStatus === st ? 'selected' : ''}>${escapeHtml(st)}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Priority</label>
                        <select name="priority" class="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white">
                            ${CHECKLIST_PRIORITIES.map(pr => `<option value="${pr}" ${(existing?.priority || 'Medium') === pr ? 'selected' : ''}>${pr}</option>`).join('')}
                        </select>
                    </div>
                </div>
            `,
            async (form) => {
                const chosenEmail = form.assigneeEmail.value.trim().toLowerCase();
                const matchedUser = authUsers.find(u => u.email === chosenEmail);
                const payload = {
                    id: existing ? existing.id : genId('chk'),
                    category: form.category.value.trim(),
                    description: form.description.value.trim(),
                    assigneeEmail: chosenEmail,
                    assigneeName: matchedUser ? matchedUser.name : (existing?.assigneeName || ''),
                    collaborators: form.collaborators.value.trim(),
                    quantitySpecs: form.quantitySpecs.value.trim(),
                    status: normalizeChecklistStatus(form.status.value),
                    priority: form.priority.value
                };
                const prevStatus = existing ? normalizeChecklistStatus(existing.status) : null;
                const prevAssigneeEmail = existing ? matchTaskToUser(existing, authUsers) : null;
                if (existing) {
                    Object.assign(existing, payload);
                } else {
                    yr.checklist.push(payload);
                }
                await persistData(existing ? 'Task updated.' : 'Task added.');
                const assigneeLabel = payload.assigneeName || chosenEmail || 'Unassigned';
                if (!existing) {
                    await recordMiqaatIntimation({
                        subHeader: 'checklist',
                        actionType: 'task-assigned',
                        recipientScope: 'admins_and_target',
                        targetUserEmails: chosenEmail ? [chosenEmail] : [],
                        detailText: `New task assigned to ${assigneeLabel}: "${payload.description}" [Priority: ${payload.priority}] (${selectedHijriYear}H)`
                    });
                } else {
                    if (prevStatus !== payload.status) {
                        await recordMiqaatIntimation({
                            subHeader: 'checklist',
                            actionType: 'status-updated',
                            recipientScope: 'admins_only',
                            detailText: `Work status updated to "${payload.status}" for "${payload.description}" (Assignee: ${assigneeLabel}, ${selectedHijriYear}H)`
                        });
                    }
                    if (chosenEmail && chosenEmail !== prevAssigneeEmail) {
                        await recordMiqaatIntimation({
                            subHeader: 'checklist',
                            actionType: 'task-assigned',
                            recipientScope: 'admins_and_target',
                            targetUserEmails: [chosenEmail],
                            detailText: `Task assigned to ${assigneeLabel}: "${payload.description}" [Priority: ${payload.priority}] (${selectedHijriYear}H)`
                        });
                    }
                }
                renderActiveTab();
            }
        );
    }

    async function updateChecklistField(taskId, field, value) {
        if (isViewOnly()) return;
        const yr = getYearData(selectedHijriYear);
        const task = yr.checklist.find(t => t.id === taskId);
        if (!task) return;
        const prevVal = field === 'status' ? normalizeChecklistStatus(task.status) : task[field];
        const nextVal = field === 'status' ? normalizeChecklistStatus(value) : value;
        task[field] = nextVal;
        await persistData(`Task ${field} updated.`);
        if (prevVal !== nextVal) {
            const authUsers = getAuthorizedUsers();
            const assigneeName = resolveChecklistTaskUserName(task, authUsers);
            if (field === 'status') {
                await recordMiqaatIntimation({
                    subHeader: 'checklist',
                    actionType: 'status-updated',
                    recipientScope: 'admins_only',
                    detailText: `Work status updated to "${nextVal}" for "${task.description}" (Assignee: ${assigneeName}, ${selectedHijriYear}H)`
                });
            } else if (field === 'priority') {
                const targetEmail = matchTaskToUser(task, authUsers);
                await recordMiqaatIntimation({
                    subHeader: 'checklist',
                    actionType: 'priority-updated',
                    recipientScope: 'admins_and_target',
                    targetUserEmails: targetEmail && targetEmail !== '__unassigned__' ? [targetEmail] : [],
                    detailText: `Task priority changed to "${nextVal}" for "${task.description}" (Assignee: ${assigneeName}, ${selectedHijriYear}H)`
                });
            }
        }
        renderActiveTab();
    }

    async function reassignChecklistTask(taskId, newUserEmail) {
        if (isViewOnly() || !newUserEmail) return;
        const yr = getYearData(selectedHijriYear);
        const task = yr.checklist.find(t => t.id === taskId);
        const targetUser = getAuthorizedUsers().find(u => u.email === newUserEmail.toLowerCase());
        if (!task || !targetUser) return;
        task.assigneeEmail = targetUser.email;
        task.assigneeName = targetUser.name;
        await persistData(`Task reassigned to ${targetUser.name}.`);
        await recordMiqaatIntimation({
            subHeader: 'checklist',
            actionType: 'task-assigned',
            recipientScope: 'admins_and_target',
            targetUserEmails: [targetUser.email],
            detailText: `New task assigned to ${targetUser.name}: "${task.description}" [Priority: ${task.priority || 'Medium'}] (${selectedHijriYear}H)`
        });
        renderActiveTab();
    }

    async function deleteChecklistTask(taskId) {
        if (isViewOnly() || !confirm('Delete this checklist task?')) return;
        const yr = getYearData(selectedHijriYear);
        const existing = yr.checklist.find(t => t.id === taskId);
        yr.checklist = yr.checklist.filter(t => t.id !== taskId);
        await persistData('Checklist task deleted.');
        if (existing) {
            await recordMiqaatIntimation({
                subHeader: 'checklist',
                actionType: 'task-deleted',
                recipientScope: 'admins_only',
                detailText: `Checklist task deleted: "${existing.description}" (${selectedHijriYear}H)`
            });
        }
        renderActiveTab();
    }

    function handleChecklistImport(event) {
        const file = event.target?.files?.[0];
        if (!file) return;
        if (typeof window.XLSX === 'undefined') {
            showToast('Excel parser library (XLSX) not loaded.', true);
            return;
        }
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const wb = window.XLSX.read(new Uint8Array(e.target.result), { type: 'array' });
                const ws = wb.Sheets[wb.SheetNames[0]];
                const rows = window.XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });

                // Find header row matching checklist columns
                let headerIdx = -1;
                for (let i = 0; i < Math.min(rows.length, 20); i++) {
                    const norm = rows[i].map(c => String(c || '').trim().toLowerCase());
                    if (norm.some(c => c.includes('task description')) || (norm.some(c => c.includes('category')) && norm.some(c => c.includes('assignee')))) {
                        headerIdx = i;
                        break;
                    }
                }
                if (headerIdx === -1) {
                    showToast('Could not detect checklist header row (expected Task Description / Primary Assignee columns).', true);
                    return;
                }

                const headers = rows[headerIdx].map(c => String(c || '').trim().toLowerCase());
                const colIdx = (keys) => headers.findIndex(h => keys.some(k => h.includes(k)));
                const iCat = colIdx(['category', 'area']);
                const iDesc = colIdx(['task description', 'description', 'task']);
                const iAss = colIdx(['primary assignee', 'assignee']);
                const iCollab = colIdx(['collaborator', 'coordinator']);
                const iQty = colIdx(['quantity', 'specs', 'qty']);
                const iStat = colIdx(['status']);
                const iPrio = colIdx(['priority']);

                const authUsers = getAuthorizedUsers();
                const imported = [];
                for (let r = headerIdx + 1; r < rows.length; r++) {
                    const row = rows[r];
                    const desc = iDesc >= 0 ? String(row[iDesc] || '').trim() : '';
                    if (!desc) continue;
                    const assigneeName = iAss >= 0 ? String(row[iAss] || '').trim() : '';
                    const matchedEmail = matchTaskToUser({ assigneeName }, authUsers);
                    const rawStatus = iStat >= 0 ? String(row[iStat] || '').trim() : 'Pending';
                    const rawPrio = iPrio >= 0 ? String(row[iPrio] || '').trim() : 'Medium';

                    imported.push({
                        id: genId('chk_imp'),
                        category: iCat >= 0 ? String(row[iCat] || '').trim() : 'General',
                        description: desc,
                        assigneeName,
                        assigneeEmail: matchedEmail !== '__unassigned__' ? matchedEmail : '',
                        collaborators: iCollab >= 0 ? String(row[iCollab] || '').trim() : '',
                        quantitySpecs: iQty >= 0 ? String(row[iQty] || '').trim() : '',
                        status: normalizeChecklistStatus(rawStatus),
                        priority: CHECKLIST_PRIORITIES.includes(rawPrio) ? rawPrio : 'Medium'
                    });
                }

                if (imported.length === 0) {
                    showToast('No valid task rows found in the uploaded file.', true);
                    return;
                }

                const yr = getYearData(selectedHijriYear);
                const replaceExisting = yr.checklist.length > 0 && confirm(`Found ${imported.length} tasks.\n\nClick OK to APPEND to existing ${yr.checklist.length} tasks, or Cancel to REPLACE all existing tasks for ${selectedHijriYear}H.`);
                if (yr.checklist.length === 0 || replaceExisting) {
                    yr.checklist = [...yr.checklist, ...imported];
                } else {
                    yr.checklist = imported;
                }

                await persistData(`Imported ${imported.length} checklist tasks into ${selectedHijriYear}H.`);
                const importedTargetEmails = Array.from(new Set(imported.map(t => (t.assigneeEmail || '').trim().toLowerCase()).filter(Boolean)));
                await recordMiqaatIntimation({
                    subHeader: 'checklist',
                    actionType: 'task-assigned',
                    recipientScope: 'admins_and_target',
                    targetUserEmails: importedTargetEmails,
                    detailText: `Imported ${imported.length} checklist task${imported.length === 1 ? '' : 's'} into ${selectedHijriYear}H`
                });
                renderActiveTab();
            } catch (err) {
                console.error(err);
                showToast('Failed to parse Excel/CSV file.', true);
            } finally {
                event.target.value = '';
            }
        };
        reader.readAsArrayBuffer(file);
    }

    function downloadChecklistTemplate() {
        if (typeof window.XLSX === 'undefined') {
            showToast('Excel library not loaded.', true);
            return;
        }
        const headers = ['Sr No', 'Category / Area', 'Task Description', 'Primary Assignee', 'Collaborators / Coordinators', 'Quantity / Specs', 'Status', 'Priority'];
        const sample = [1, 'Seating & Furniture', 'Procurement of Chairs without handles', 'Mustaali Lohawala', 'Huzaifa Rampurawala', '100 Nos', 'Pending', 'High'];
        const ws = window.XLSX.utils.aoa_to_sheet([headers, sample]);
        const wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, ws, 'Checklist_Import');
        window.XLSX.writeFile(wb, `Miqaat_Checklist_Template_${selectedHijriYear}H.xlsx`);
    }

    // --- Miqaat Events Details CRUD ---
    function openEventDetailModal(sectionKey, rowId = null) {
        if (isViewOnly()) return;
        const yr = getYearData(selectedHijriYear);
        const list = yr[sectionKey] || [];
        const existing = rowId ? list.find(r => r.id === rowId) : null;
        const sectionTitle = sectionKey === 'eventsTehriri' ? 'Tehriri Imtehan' : 'Other Events During Imtehan';

        openFormModal(
            `<i class="fa-solid fa-clipboard-list text-amber-300"></i> ${existing ? 'Edit' : 'Add'} ${sectionTitle} Entry`,
            `
                <div>
                    <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Description *</label>
                    <textarea name="description" rows="2" required class="w-full p-2 border border-gray-300 rounded-lg text-sm">${escapeHtml(existing?.description || '')}</textarea>
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Hastak (One name per line)</label>
                    <textarea name="hastak" rows="2" class="w-full p-2 border border-gray-300 rounded-lg text-sm">${escapeHtml(existing?.hastak || '')}</textarea>
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Requirements</label>
                    <textarea name="requirements" rows="3" class="w-full p-2 border border-gray-300 rounded-lg text-sm">${escapeHtml(existing?.requirements || '')}</textarea>
                </div>
                <div>
                    <label class="block text-xs font-bold text-yellow-900 uppercase mb-1">Checklist for work to be done</label>
                    <textarea name="checklist" rows="2" class="w-full p-2 border border-yellow-300 bg-yellow-50/50 rounded-lg text-sm">${escapeHtml(existing?.checklist || '')}</textarea>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                    <div class="sm:col-span-2">
                        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Remarks</label>
                        <input type="text" name="remarks" value="${escapeHtml(existing?.remarks || '')}" class="w-full p-2 border border-gray-300 rounded-lg text-sm">
                    </div>
                    <label class="flex items-center gap-2 pt-4 cursor-pointer">
                        <input type="checkbox" name="done" ${existing?.done ? 'checked' : ''} class="h-4 w-4 rounded text-emerald-600">
                        <span class="text-sm font-bold text-gray-800">Mark as Done</span>
                    </label>
                </div>
            `,
            async (form) => {
                const payload = {
                    id: existing ? existing.id : genId('evd'),
                    description: form.description.value.trim(),
                    hastak: form.hastak.value.trim(),
                    requirements: form.requirements.value.trim(),
                    checklist: form.checklist.value.trim(),
                    remarks: form.remarks.value.trim(),
                    done: form.done.checked
                };
                if (existing) {
                    Object.assign(existing, payload);
                } else {
                    yr[sectionKey].push(payload);
                }
                await persistData(existing ? 'Event entry updated.' : 'Event entry added.');
                await recordMiqaatIntimation({
                    subHeader: 'events-details',
                    actionType: existing ? 'event-updated' : 'event-added',
                    recipientScope: 'all',
                    detailText: `${existing ? 'Updated' : 'Added'} Miqaat Event "${form.description.value.trim()}" (${selectedHijriYear}H)`
                });
                renderActiveTab();
            }
        );
    }

    async function toggleEventDetailDone(sectionKey, rowId, checked) {
        if (isViewOnly()) return;
        const yr = getYearData(selectedHijriYear);
        const item = (yr[sectionKey] || []).find(r => r.id === rowId);
        if (!item) return;
        item.done = Boolean(checked);
        await persistData('Checklist status saved.');
        await recordMiqaatIntimation({
            subHeader: 'events-details',
            actionType: 'event-status-updated',
            recipientScope: 'all',
            detailText: `Marked Miqaat Event "${item.description}" as ${checked ? 'Done' : 'Pending'} (${selectedHijriYear}H)`
        });
    }

    async function deleteEventDetailRow(sectionKey, rowId) {
        if (isViewOnly() || !confirm('Delete this Miqaat event entry?')) return;
        const yr = getYearData(selectedHijriYear);
        yr[sectionKey] = (yr[sectionKey] || []).filter(r => r.id !== rowId);
        await persistData('Event entry deleted.');
        renderActiveTab();
    }

    // --- Budget Categories & Single Row CRUD ---
    function openAddBudgetCategoryModal() {
        if (isViewOnly()) return;
        const existingCats = getBudgetCategories();
        openFormModal(
            `<i class="fa-solid fa-folder-plus text-amber-300"></i> Add Budget Category`,
            `
                <div>
                    <label class="block text-xs font-bold text-gray-700 uppercase mb-1">New Category Name *</label>
                    <input type="text" name="categoryName" required placeholder="e.g. Sound & AV, Security, Stationery" class="w-full p-2.5 border border-gray-300 rounded-lg text-sm">
                </div>
                <div class="bg-gray-50 border border-gray-200 rounded-lg p-3">
                    <div class="text-[11px] font-bold uppercase text-gray-500 mb-1.5">Existing Categories (Alphabetical)</div>
                    <div class="flex flex-wrap gap-1.5">
                        ${existingCats.map(c => `<span class="text-xs font-semibold bg-white border border-gray-200 text-gray-700 px-2 py-0.5 rounded-md">${escapeHtml(c)}</span>`).join('')}
                    </div>
                </div>
            `,
            async (form) => {
                const name = form.categoryName.value.trim();
                if (!name) return false;
                const alreadyExists = getBudgetCategories().some(c => c.toLowerCase() === name.toLowerCase());
                if (alreadyExists) {
                    showToast(`Category "${name}" already exists.`, true);
                    return false;
                }
                registerBudgetCategory(name);
                await persistData(`Added category "${name}".`);
                renderActiveTab();
            }
        );
    }

    async function updateBudgetCategory(rowId, newCategory) {
        if (isViewOnly()) return;
        const yr = getYearData(selectedHijriYear);
        const row = (yr.budget || []).find(r => r.id === rowId);
        if (!row) return;
        row.category = newCategory;
        yr.budget = sortBudgetRows(yr.budget);
        await persistData('Budget category updated.');
        renderActiveTab();
    }

    function openBudgetRowModal(rowId = null) {
        if (isViewOnly()) return;
        const yr = getYearData(selectedHijriYear);
        const existing = rowId ? yr.budget.find(r => r.id === rowId) : null;
        const categories = getBudgetCategories(yr);
        const existingItem = existing ? (existing.itemDetails !== undefined ? existing.itemDetails : (existing.item || '')) : '';

        openFormModal(
            `<i class="fa-solid fa-indian-rupee-sign text-amber-300"></i> ${existing ? 'Edit' : 'Add'} Budget Row`,
            `
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Category *</label>
                        <select name="category" required class="w-full p-2 border border-gray-300 rounded-lg text-sm bg-white"
                            onchange="const wrap=document.getElementById('miqaatBudgetNewCatWrap'); const inp=document.getElementById('miqaatBudgetNewCatInput'); if(this.value==='__add_new__'){wrap.classList.remove('hidden'); inp.required=true; inp.focus();}else{wrap.classList.add('hidden'); inp.required=false;}">
                            ${categories.map(c => `<option value="${escapeHtml(c)}" ${(existing?.category || categories[0]) === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
                            <option value="__add_new__">+ Add New Category...</option>
                        </select>
                        <div id="miqaatBudgetNewCatWrap" class="hidden mt-2">
                            <input type="text" id="miqaatBudgetNewCatInput" name="newCategoryName" placeholder="Enter new category name" class="w-full p-2 border border-emerald-400 bg-emerald-50/40 rounded-lg text-sm">
                        </div>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-emerald-900 uppercase mb-1">Amount (₹) *</label>
                        <input type="number" step="any" min="0" name="amount" required value="${existing ? computeRowAmount(existing) : 0}" class="w-full p-2 border-2 border-emerald-400 bg-emerald-50 rounded-lg text-sm font-bold text-emerald-950">
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Item Details *</label>
                    <input type="text" name="itemDetails" required value="${escapeHtml(existingItem)}" placeholder="Enter item details" class="w-full p-2 border border-gray-300 rounded-lg text-sm">
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Rate Details</label>
                    <input type="text" name="rateDetails" value="${escapeHtml(existing?.rateDetails || '')}" placeholder="e.g. 100 Nos x ₹250 / day" class="w-full p-2 border border-gray-300 rounded-lg text-sm">
                </div>
                <div>
                    <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Remarks</label>
                    <input type="text" name="remarks" value="${escapeHtml(existing?.remarks || '')}" placeholder="Optional remarks" class="w-full p-2 border border-gray-300 rounded-lg text-sm">
                </div>
            `,
            async (form) => {
                let chosenCategory = form.category.value.trim();
                if (chosenCategory === '__add_new__') {
                    const customName = (form.newCategoryName?.value || '').trim();
                    if (!customName) {
                        showToast('Please enter a new category name.', true);
                        return false;
                    }
                    chosenCategory = registerBudgetCategory(customName);
                }
                const curUser = getCurrentUserInfo();
                const payload = {
                    id: existing ? existing.id : genId('bdg'),
                    category: chosenCategory || categories[0] || 'HR',
                    itemDetails: form.itemDetails.value.trim(),
                    amount: Number(form.amount.value) || 0,
                    rateDetails: form.rateDetails.value.trim(),
                    remarks: form.remarks.value.trim(),
                    addedBy: existing ? (existing.addedBy || '') : (curUser.name || '')
                };
                if (existing) {
                    Object.assign(existing, payload);
                } else {
                    yr.budget.push(payload);
                }
                yr.budget = sortBudgetRows(yr.budget);
                await persistData(existing ? 'Budget row updated.' : 'Budget row added.');
                await recordMiqaatIntimation({
                    subHeader: 'budget',
                    actionType: existing ? 'budget-updated' : 'budget-added',
                    recipientScope: 'all',
                    detailText: `${existing ? 'Updated' : 'Added'} Imtehan Budget item "${form.itemDetails.value.trim()}" (${selectedHijriYear}H)`
                });
                renderActiveTab();
            }
        );
    }

    async function deleteBudgetRow(rowId) {
        if (isViewOnly() || !confirm('Delete this budget row?')) return;
        const yr = getYearData(selectedHijriYear);
        yr.budget = yr.budget.filter(r => r.id !== rowId);
        await persistData('Budget row deleted.');
        renderActiveTab();
    }

    // --- Budget Excel-Style Full Table Modal ---
    function openFullBudgetModal() {
        if (isViewOnly()) return;
        ensureModalsMounted();
        const yr = getYearData(selectedHijriYear);
        const categories = getBudgetCategories(yr);
        const defaultCat = categories[0] || 'HR';
        const curUser = getCurrentUserInfo();
        fullBudgetDraftRows = sortBudgetRows(yr.budget || []).map(r => ({
            id: r.id || genId('bdg'),
            category: r.category || defaultCat,
            itemDetails: r.itemDetails !== undefined ? r.itemDetails : (r.item || ''),
            amount: computeRowAmount(r),
            rateDetails: r.rateDetails || '',
            remarks: r.remarks || '',
            addedBy: r.addedBy || ''
        }));
        if (fullBudgetDraftRows.length === 0) {
            fullBudgetDraftRows.push({
                id: genId('bdg'),
                category: defaultCat,
                itemDetails: '',
                amount: 0,
                rateDetails: '',
                remarks: '',
                addedBy: curUser.name || ''
            });
        }
        document.getElementById('miqaatFullBudgetYearLabel').textContent = `${selectedHijriYear}H`;
        renderFullBudgetDraftGrid();
        document.getElementById('miqaatFullBudgetModal').classList.remove('hidden');
    }

    function renderFullBudgetDraftGrid() {
        const tbody = document.getElementById('miqaatFullBudgetGridBody');
        if (!tbody) return;
        const yr = getYearData(selectedHijriYear);
        const baseCats = getBudgetCategories(yr);
        const seen = new Map();
        [...baseCats, ...fullBudgetDraftRows.map(r => r.category)].forEach(c => {
            const t = String(c || '').trim();
            if (t && !seen.has(t.toLowerCase())) seen.set(t.toLowerCase(), t);
        });
        const categories = Array.from(seen.values()).sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }));
        const defaultCat = categories[0] || 'HR';

        tbody.innerHTML = fullBudgetDraftRows.map((r, idx) => `
            <tr class="border-b border-gray-200 hover:bg-emerald-50/40">
                <td class="p-1.5 text-center font-bold text-gray-500">${idx + 1}</td>
                <td class="p-1.5">
                    <select onchange="window.MiqaatModule.updateFullBudgetCell(${idx}, 'category', this.value)">
                        ${categories.map(c => `<option value="${escapeHtml(c)}" ${(r.category || defaultCat) === c ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
                    </select>
                </td>
                <td class="p-1.5">
                    <input type="text" value="${escapeHtml(r.itemDetails || '')}" placeholder="Item Details"
                        oninput="window.MiqaatModule.updateFullBudgetCell(${idx}, 'itemDetails', this.value)">
                </td>
                <td class="p-1.5">
                    <input type="number" step="any" min="0" id="miqaatExcelAmt_${idx}" class="text-right font-bold text-emerald-900" value="${computeRowAmount(r)}"
                        oninput="window.MiqaatModule.updateFullBudgetCell(${idx}, 'amount', this.value)">
                </td>
                <td class="p-1.5">
                    <input type="text" value="${escapeHtml(r.rateDetails || '')}" placeholder="Rate Details"
                        oninput="window.MiqaatModule.updateFullBudgetCell(${idx}, 'rateDetails', this.value)">
                </td>
                <td class="p-1.5">
                    <input type="text" value="${escapeHtml(r.remarks || '')}" placeholder="Remarks"
                        oninput="window.MiqaatModule.updateFullBudgetCell(${idx}, 'remarks', this.value)">
                </td>
                <td class="p-1.5 text-center">
                    <button type="button" onclick="window.MiqaatModule.removeFullBudgetDraftRow(${idx})" class="text-red-500 hover:text-red-700 p-1" title="Remove row"><i class="fa-solid fa-xmark"></i></button>
                </td>
                <td class="p-1.5 text-gray-600 font-semibold whitespace-nowrap">${escapeHtml(r.addedBy || '—')}</td>
            </tr>
        `).join('');

        updateFullBudgetLiveTotal();
    }

    function updateFullBudgetCell(idx, field, val) {
        const row = fullBudgetDraftRows[idx];
        if (!row) return;
        if (field === 'amount') {
            row.amount = Number(val) || 0;
        } else {
            row[field] = val;
        }
        updateFullBudgetLiveTotal();
    }

    function updateFullBudgetLiveTotal() {
        const total = fullBudgetDraftRows.reduce((sum, r) => sum + computeRowAmount(r), 0);
        const el = document.getElementById('miqaatFullBudgetLiveTotal');
        if (el) el.textContent = formatINR(total);
    }

    function addFullBudgetDraftRow() {
        const categories = getBudgetCategories();
        const curUser = getCurrentUserInfo();
        fullBudgetDraftRows.push({
            id: genId('bdg'),
            category: categories[0] || 'HR',
            itemDetails: '',
            amount: 0,
            rateDetails: '',
            remarks: '',
            addedBy: curUser.name || ''
        });
        renderFullBudgetDraftGrid();
    }

    function removeFullBudgetDraftRow(idx) {
        fullBudgetDraftRows.splice(idx, 1);
        renderFullBudgetDraftGrid();
    }

    async function saveFullBudgetGrid() {
        if (isViewOnly()) return;
        const yr = getYearData(selectedHijriYear);
        const categories = getBudgetCategories(yr);
        const defaultCat = categories[0] || 'HR';
        const curUser = getCurrentUserInfo();
        const cleaned = fullBudgetDraftRows
            .filter(r => (r.itemDetails || '').trim() || computeRowAmount(r) > 0)
            .map(r => ({
                id: r.id || genId('bdg'),
                category: (r.category || '').trim() || defaultCat,
                itemDetails: (r.itemDetails || '').trim(),
                amount: computeRowAmount(r),
                rateDetails: (r.rateDetails || '').trim(),
                remarks: (r.remarks || '').trim(),
                addedBy: (r.addedBy || '').trim() || (curUser.name || '')
            }));
        yr.budget = sortBudgetRows(cleaned);
        await persistData(`Saved all ${yr.budget.length} budget rows.`);
        await recordMiqaatIntimation({
            subHeader: 'budget',
            actionType: 'budget-grid-saved',
            recipientScope: 'all',
            detailText: `Updated Imtehan Budget full grid (${yr.budget.length} rows, ${selectedHijriYear}H)`
        });
        closeModal('miqaatFullBudgetModal');
        renderActiveTab();
    }

    // --- Budget Analysis Chart Modal ---
    function openBudgetAnalysisModal() {
        ensureModalsMounted();
        document.getElementById('miqaatAnalysisYearLabel').textContent = `${selectedHijriYear}H`;
        document.getElementById('miqaatBudgetAnalysisModal').classList.remove('hidden');
        renderBudgetAnalysisChart();
    }

    function setBudgetChartType(type) {
        budgetAnalysisChartType = type === 'pie' ? 'pie' : 'bar';
        const btnBar = document.getElementById('miqaatChartBtnBar');
        const btnPie = document.getElementById('miqaatChartBtnPie');
        if (btnBar && btnPie) {
            btnBar.className = budgetAnalysisChartType === 'bar'
                ? 'px-3.5 py-1.5 text-xs font-bold bg-emerald-700 text-white'
                : 'px-3.5 py-1.5 text-xs font-bold bg-white text-emerald-800 hover:bg-emerald-50';
            btnPie.className = budgetAnalysisChartType === 'pie'
                ? 'px-3.5 py-1.5 text-xs font-bold bg-emerald-700 text-white'
                : 'px-3.5 py-1.5 text-xs font-bold bg-white text-emerald-800 hover:bg-emerald-50';
        }
        renderBudgetAnalysisChart();
    }

    function renderBudgetAnalysisChart() {
        const yr = getYearData(selectedHijriYear);
        const rows = yr.budget || [];
        const byCat = new Map();
        rows.forEach(r => {
            const cat = (r.category || 'Uncategorized').trim() || 'Uncategorized';
            byCat.set(cat, (byCat.get(cat) || 0) + computeRowAmount(r));
        });

        const entries = Array.from(byCat.entries()).sort((a, b) => b[1] - a[1]);
        const grandTotal = entries.reduce((sum, [, val]) => sum + val, 0);

        const totalEl = document.getElementById('miqaatAnalysisGrandTotal');
        if (totalEl) totalEl.textContent = formatINR(grandTotal);

        const canvas = document.getElementById('miqaatBudgetChartCanvas');
        const emptyEl = document.getElementById('miqaatBudgetChartEmpty');
        const summaryEl = document.getElementById('miqaatBudgetCategorySummaryTable');

        if (budgetAnalysisChartInstance) {
            budgetAnalysisChartInstance.destroy();
            budgetAnalysisChartInstance = null;
        }

        if (entries.length === 0) {
            if (canvas) canvas.classList.add('hidden');
            if (emptyEl) emptyEl.classList.remove('hidden');
            if (summaryEl) summaryEl.innerHTML = '';
            return;
        }

        if (canvas) canvas.classList.remove('hidden');
        if (emptyEl) emptyEl.classList.add('hidden');

        const palette = [
            '#059669', '#d97706', '#2563eb', '#dc2626', '#7c3aed',
            '#0891b2', '#db2777', '#65a30d', '#ea580c', '#4f46e5', '#0f766e'
        ];
        const labels = entries.map(([cat]) => cat);
        const values = entries.map(([, amt]) => amt);
        const colors = labels.map((_, i) => palette[i % palette.length]);

        if (typeof window.Chart !== 'undefined' && canvas) {
            budgetAnalysisChartInstance = new window.Chart(canvas.getContext('2d'), {
                type: budgetAnalysisChartType,
                data: {
                    labels,
                    datasets: [{
                        label: 'Category Total (₹)',
                        data: values,
                        backgroundColor: colors,
                        borderColor: '#ffffff',
                        borderWidth: budgetAnalysisChartType === 'pie' ? 2 : 1,
                        borderRadius: budgetAnalysisChartType === 'bar' ? 6 : 0
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            display: budgetAnalysisChartType === 'pie',
                            position: 'right'
                        },
                        tooltip: {
                            callbacks: {
                                label: (ctx) => {
                                    const val = Number(ctx.raw) || 0;
                                    const pct = grandTotal > 0 ? ((val / grandTotal) * 100).toFixed(1) : '0.0';
                                    return ` ${ctx.label}: ${formatINR(val)} (${pct}%)`;
                                }
                            }
                        }
                    },
                    scales: budgetAnalysisChartType === 'bar' ? {
                        y: {
                            beginAtZero: true,
                            ticks: {
                                callback: (v) => '₹' + Number(v).toLocaleString('en-IN')
                            }
                        }
                    } : undefined
                }
            });
        }

        if (summaryEl) {
            summaryEl.innerHTML = `
                <table class="w-full text-xs sm:text-sm border border-gray-200 rounded-lg overflow-hidden">
                    <thead class="bg-gray-100 text-gray-700 text-xs uppercase">
                        <tr>
                            <th class="px-3 py-2 text-left">Category</th>
                            <th class="px-3 py-2 text-right">Amount (₹)</th>
                            <th class="px-3 py-2 text-right">Share</th>
                        </tr>
                    </thead>
                    <tbody class="divide-y divide-gray-100">
                        ${entries.map(([cat, amt], i) => {
                            const pct = grandTotal > 0 ? ((amt / grandTotal) * 100).toFixed(1) : '0.0';
                            return `
                                <tr>
                                    <td class="px-3 py-2 font-semibold text-gray-800 flex items-center gap-2">
                                        <span class="w-3 h-3 rounded-full inline-block shrink-0" style="background:${palette[i % palette.length]}"></span>
                                        <span>${escapeHtml(cat)}</span>
                                    </td>
                                    <td class="px-3 py-2 text-right font-bold text-emerald-900">${formatINR(amt)}</td>
                                    <td class="px-3 py-2 text-right text-gray-600 font-semibold">${pct}%</td>
                                </tr>
                            `;
                        }).join('')}
                    </tbody>
                </table>
            `;
        }
    }

    // --- Aqa Maula Daily Events CRUD & Last Year Modal ---
    function openDailyEventModal(eventId = null) {
        if (isViewOnly()) return;
        const yr = getYearData(selectedHijriYear);
        const list = getMergedDailyEvents(yr);
        const existing = eventId ? list.find(e => e.id === eventId) : null;
        const existingNight = existing ? (existing.nightProgram !== undefined ? existing.nightProgram : (existing.events || '')) : '';

        openFormModal(
            `<i class="fa-solid fa-star-and-crescent text-amber-300"></i> ${existing ? 'Edit' : 'Add'} Date &amp; Daily Events`,
            `
                <p class="text-xs text-gray-500 -mt-1">All fields are optional — fill in whichever columns apply for this date.</p>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">English Date</label>
                        <input type="date" name="englishDate" value="${escapeHtml(existing?.englishDate || '')}" class="w-full p-2 border border-gray-300 rounded-lg text-sm"
                            onchange="const d=this.value; if(d){ const dt=new Date(d+'T00:00:00'); this.form.day.value=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][dt.getDay()]||''; }">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Hijri Date</label>
                        <input type="text" name="hijriDate" placeholder="e.g. 6 Rajab" value="${escapeHtml(existing?.hijriDate || '')}" class="w-full p-2 border border-gray-300 rounded-lg text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-gray-700 uppercase mb-1">Day</label>
                        <input type="text" name="day" placeholder="e.g. Thursday" value="${escapeHtml(existing?.day || getDayNameFromIso(existing?.englishDate || ''))}" class="w-full p-2 border border-gray-300 rounded-lg text-sm">
                    </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-emerald-50/60 p-3 rounded-lg border border-emerald-200">
                    <div>
                        <label class="block text-xs font-bold text-emerald-900 uppercase mb-1">Paper 1</label>
                        <input type="text" name="paper1" placeholder="Optional (auto-filled from Timetable)" value="${escapeHtml(existing?.paper1 || '')}" class="w-full p-2 border border-emerald-300 rounded-lg text-sm bg-white">
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-emerald-900 uppercase mb-1">Paper 2</label>
                        <input type="text" name="paper2" placeholder="Optional (auto-filled from Timetable)" value="${escapeHtml(existing?.paper2 || '')}" class="w-full p-2 border border-emerald-300 rounded-lg text-sm bg-white">
                    </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-bold text-orange-900 uppercase mb-1">Route Program</label>
                        <textarea name="routeProgram" rows="2" placeholder="e.g. 1 Aqiqa at Bab Zuwaila" class="w-full p-2 border border-orange-300 bg-orange-50/40 rounded-lg text-sm">${escapeHtml(existing?.routeProgram || '')}</textarea>
                    </div>
                    <div>
                        <label class="block text-xs font-bold text-blue-900 uppercase mb-1">Dignitary Visit</label>
                        <textarea name="dignitaryVisit" rows="2" placeholder="e.g. Before Imtehaan Route in Talebaat Mawaid..." class="w-full p-2 border border-blue-300 bg-blue-50/40 rounded-lg text-sm">${escapeHtml(existing?.dignitaryVisit || '')}</textarea>
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-bold text-yellow-900 uppercase mb-1">Night Program Details</label>
                    <textarea name="nightProgram" rows="3" placeholder="- Program 1&#10;- Program 2" class="w-full p-2 border border-yellow-300 bg-yellow-50/40 rounded-lg text-sm">${escapeHtml(existingNight)}</textarea>
                </div>
                <div>
                    <label class="block text-xs font-bold text-blue-900 uppercase mb-1">Marol Prog (Q/M/Z)</label>
                    <input type="text" name="marolProg" placeholder="e.g. 1 Hour / 45 mins" value="${escapeHtml(existing?.marolProg || '')}" class="w-full p-2 border border-blue-300 bg-blue-50/40 rounded-lg text-sm">
                </div>
            `,
            async (form) => {
                const payload = {
                    id: existing ? existing.id : genId('dev'),
                    englishDate: form.englishDate.value.trim(),
                    hijriDate: form.hijriDate.value.trim(),
                    day: form.day.value.trim() || getDayNameFromIso(form.englishDate.value.trim()),
                    paper1: form.paper1.value.trim(),
                    paper2: form.paper2.value.trim(),
                    routeProgram: form.routeProgram.value.trim(),
                    dignitaryVisit: form.dignitaryVisit.value.trim(),
                    nightProgram: form.nightProgram.value.trim(),
                    marolProg: form.marolProg.value.trim(),
                    fromTimetableId: existing?.fromTimetableId || ''
                };
                if (existing) {
                    delete existing.events;
                    Object.assign(existing, payload);
                } else {
                    yr.dailyEvents.push(payload);
                }
                await persistData(existing ? 'Daily event updated.' : 'Date added to Daily Events.');
                await recordMiqaatIntimation({
                    subHeader: 'daily-events',
                    actionType: existing ? 'daily-event-updated' : 'daily-event-added',
                    recipientScope: 'all',
                    detailText: `${existing ? 'Updated' : 'Added'} Aqa Maula Daily Event for ${form.englishDate.value || form.hijriDate.value} (${selectedHijriYear}H)`
                });
                renderActiveTab();
            }
        );
    }

    async function deleteDailyEvent(eventId) {
        if (isViewOnly() || !confirm('Delete this daily event entry?')) return;
        const yr = getYearData(selectedHijriYear);
        yr.dailyEvents = yr.dailyEvents.filter(e => e.id !== eventId);
        await persistData('Daily event deleted.');
        renderActiveTab();
    }

    function openLastYearEventsModal() {
        ensureModalsMounted();
        lastYearModalMode = '1447h';
        renderLastYearModalContent();
        document.getElementById('miqaatLastYearModal').classList.remove('hidden');
    }

    function setLastYearModalMode(mode) {
        lastYearModalMode = mode;
        renderLastYearModalContent();
    }

    function renderLastYearModalContent() {
        const prevYear = String(Number(selectedHijriYear) - 1);
        const allData = getAllData();
        const prevYearEvents = allData.years?.[prevYear]?.dailyEvents || [];

        const tabsEl = document.getElementById('miqaatLastYearTabs');
        const bodyEl = document.getElementById('miqaatLastYearBody');
        if (!tabsEl || !bodyEl) return;

        tabsEl.innerHTML = `
            <button type="button" onclick="window.MiqaatModule.setLastYearModalMode('1447h')"
                class="px-4 py-2 text-xs font-bold rounded-t-lg border-b-2 transition ${lastYearModalMode === '1447h' ? 'border-emerald-700 text-emerald-900 bg-white' : 'border-transparent text-gray-500 hover:text-gray-800'}">
                Imtehaan Tehriri 1447H — Reference Program List
            </button>
            <button type="button" onclick="window.MiqaatModule.setLastYearModalMode('prev-year')"
                class="px-4 py-2 text-xs font-bold rounded-t-lg border-b-2 transition ${lastYearModalMode === 'prev-year' ? 'border-emerald-700 text-emerald-900 bg-white' : 'border-transparent text-gray-500 hover:text-gray-800'}">
                Saved ${prevYear}H Daily Events (${prevYearEvents.length})
            </button>
        `;

        if (lastYearModalMode === '1447h') {
            bodyEl.innerHTML = `
                <div class="mb-3 flex items-center justify-between">
                    <h4 class="text-sm sm:text-base font-extrabold text-gray-900">IMTEHAAN TEHRIRI 1447H - PROGRAM LIST</h4>
                    <span class="text-xs font-semibold text-gray-500">Reference Schedule</span>
                </div>
                <div class="overflow-x-auto border border-gray-300 rounded-xl">
                    <table class="w-full text-xs sm:text-sm border-collapse">
                        <thead>
                            <tr class="text-left font-extrabold text-gray-900 border-b border-gray-300">
                                <th class="px-3 py-2.5 bg-gray-100 border-r border-gray-300 whitespace-nowrap">Hijri Date</th>
                                <th class="px-3 py-2.5 bg-gray-100 border-r border-gray-300 whitespace-nowrap">English Date</th>
                                <th class="px-3 py-2.5 bg-gray-100 border-r border-gray-300 whitespace-nowrap">Day</th>
                                <th class="px-3 py-2.5 bg-orange-200 border-r border-gray-300 min-w-[180px]">Route Program</th>
                                <th class="px-3 py-2.5 bg-blue-300 border-r border-gray-300 min-w-[180px]">Dignitary Visit</th>
                                <th class="px-3 py-2.5 bg-yellow-200 border-r border-gray-300 min-w-[260px]">Night Program Details</th>
                                <th class="px-3 py-2.5 bg-blue-300 whitespace-nowrap">Marol Prog (Q/M/Z)</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-300">
                            ${LAST_YEAR_1447H_PROGRAMS.map(p => `
                                <tr class="align-top">
                                    <td class="px-3 py-2.5 font-bold text-gray-900 bg-white border-r border-gray-300 whitespace-nowrap">${escapeHtml(p.hijriDate)}</td>
                                    <td class="px-3 py-2.5 text-gray-800 bg-white border-r border-gray-300 whitespace-nowrap">${escapeHtml(p.englishDate)}</td>
                                    <td class="px-3 py-2.5 text-gray-800 bg-white border-r border-gray-300 whitespace-nowrap">${escapeHtml(p.day)}</td>
                                    <td class="px-3 py-2.5 bg-orange-100/80 text-gray-900 border-r border-gray-300">${nl2br(p.routeProgram)}</td>
                                    <td class="px-3 py-2.5 bg-blue-100/80 text-gray-900 border-r border-gray-300">${nl2br(p.dignitaryVisit)}</td>
                                    <td class="px-3 py-2.5 bg-yellow-100/80 text-gray-900 border-r border-gray-300">${nl2br(p.nightProgram)}</td>
                                    <td class="px-3 py-2.5 bg-blue-100/80 font-bold text-center text-gray-900 whitespace-nowrap">${escapeHtml(p.marolProg)}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } else {
            bodyEl.innerHTML = prevYearEvents.length === 0
                ? `<div class="text-center py-10 text-gray-500 text-sm">No saved daily events found for ${prevYear}H yet.</div>`
                : `
                    <table class="w-full text-xs sm:text-sm border-collapse border border-gray-300 rounded-xl overflow-hidden">
                        <thead>
                            <tr class="text-left font-extrabold text-gray-900 border-b border-gray-300">
                                <th class="px-3 py-2 bg-gray-100 border-r border-gray-300 whitespace-nowrap">Hijri Date</th>
                                <th class="px-3 py-2 bg-gray-100 border-r border-gray-300 whitespace-nowrap">English Date</th>
                                <th class="px-3 py-2 bg-gray-100 border-r border-gray-300 whitespace-nowrap">Day</th>
                                <th class="px-3 py-2 bg-orange-200 border-r border-gray-300">Route Program</th>
                                <th class="px-3 py-2 bg-blue-300 border-r border-gray-300">Dignitary Visit</th>
                                <th class="px-3 py-2 bg-yellow-200 border-r border-gray-300">Night Program Details</th>
                                <th class="px-3 py-2 bg-blue-300 whitespace-nowrap">Marol Prog (Q/M/Z)</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-gray-300">
                            ${prevYearEvents.map(ev => `
                                <tr class="align-top">
                                    <td class="px-3 py-2 font-bold border-r border-gray-300 whitespace-nowrap">${escapeHtml(ev.hijriDate || '—')}</td>
                                    <td class="px-3 py-2 border-r border-gray-300 whitespace-nowrap">${ev.englishDate ? formatDisplayDate(ev.englishDate) : '—'}</td>
                                    <td class="px-3 py-2 border-r border-gray-300 whitespace-nowrap">${escapeHtml(ev.day || getDayNameFromIso(ev.englishDate) || '—')}</td>
                                    <td class="px-3 py-2 bg-orange-50/80 border-r border-gray-300">${nl2br(ev.routeProgram || '')}</td>
                                    <td class="px-3 py-2 bg-blue-50/80 border-r border-gray-300">${nl2br(ev.dignitaryVisit || '')}</td>
                                    <td class="px-3 py-2 bg-yellow-50/80 border-r border-gray-300">${nl2br(ev.nightProgram || ev.events || '')}</td>
                                    <td class="px-3 py-2 bg-blue-50/80 font-bold text-center whitespace-nowrap">${escapeHtml(ev.marolProg || '')}</td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                `;
        }
    }

    // =========================================================================
    // PUBLIC API EXPOSED TO index.html
    // =========================================================================


    // =========================================================================
    // MIQAAT INTIMATIONS (Module-Open + Sub-Header-Specific Pop-Ups & Badges)
    // =========================================================================

    function updateNotificationBadges() {
        const bridge = getBridge();
        if (!bridge || typeof bridge.getUnseenNotifications !== 'function') return;
        Object.keys(MIQAAT_SUBHEADER_LABELS).forEach(subKey => {
            const el = document.getElementById(`miqaatSubBadge-${subKey}`);
            if (!el) return;
            const list = bridge.getUnseenNotifications(subKey) || [];
            if (list.length > 0) {
                el.textContent = String(list.length);
                el.classList.remove('hidden');
            } else {
                el.textContent = '';
                el.classList.add('hidden');
            }
        });
    }

    function renderIntimationListHtml(items) {
        return items.map(n => {
            const badgeColor = n.actionType === 'status-updated'
                ? 'bg-blue-100 text-blue-900 border-blue-200'
                : (n.actionType === 'task-assigned'
                    ? 'bg-amber-100 text-amber-950 border-amber-300'
                    : 'bg-emerald-100 text-emerald-900 border-emerald-200');
            const badgeText = n.actionType === 'status-updated'
                ? 'Work Status Updated'
                : (n.actionType === 'task-assigned'
                    ? 'New Task Assigned'
                    : (MIQAAT_SUBHEADER_LABELS[n.subHeader] || 'Update'));
            return `
                <div class="bg-white rounded-xl border border-gray-200 p-3.5 shadow-xs">
                    <div class="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <span class="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${badgeColor}">${escapeHtml(badgeText)}</span>
                        <span class="text-[11px] text-gray-500 font-medium">${escapeHtml(n.createdAt || '')}</span>
                    </div>
                    <p class="text-sm font-semibold text-gray-900 leading-snug">${escapeHtml(n.detailText || '')}</p>
                    <p class="text-xs text-gray-500 mt-1"><i class="fa-solid fa-user-pen mr-1 text-emerald-700"></i>By ${escapeHtml(n.actorName || n.actorEmail || 'Team Member')}</p>
                </div>
            `;
        }).join('');
    }

    async function openModuleEntryIntimations(forceRefresh = true) {
        ensureUiMounted();
        ensureModalsMounted();
        const bridge = getBridge();
        if (!bridge || typeof bridge.getUnseenNotifications !== 'function') return;

        if (forceRefresh && typeof bridge.refreshNotificationsFromCloud === 'function') {
            await bridge.refreshNotificationsFromCloud();
        }
        updateNotificationBadges();

        const allUnseen = bridge.getUnseenNotifications() || [];
        if (allUnseen.length === 0) return;

        const activeUnseen = allUnseen.filter(n => (n.subHeader || 'dashboard') === activeSubTab);
        const otherBySub = new Map();
        allUnseen.forEach(n => {
            const sub = n.subHeader || 'dashboard';
            if (sub === activeSubTab) return;
            if (!otherBySub.has(sub)) otherBySub.set(sub, []);
            otherBySub.get(sub).push(n);
        });

        const modalEl = document.getElementById('miqaatIntimationModal');
        const titleEl = document.getElementById('miqaatIntimationTitle');
        const subEl = document.getElementById('miqaatIntimationSubtitle');
        const bodyEl = document.getElementById('miqaatIntimationBody');
        if (!modalEl || !bodyEl) return;

        const activeLabel = MIQAAT_SUBHEADER_LABELS[activeSubTab] || activeSubTab;
        titleEl.innerHTML = `<i class="fa-solid fa-bell text-amber-300"></i> <span>Miqaat Intimations (${allUnseen.length} New)</span>`;
        subEl.textContent = activeUnseen.length > 0
            ? `Showing updates for ${activeLabel} and pending intimations in other sub-headers.`
            : 'You have new intimations in the Miqaat sub-headers below. Open each sub-header to view its specific intimation.';

        let htmlParts = [];
        if (activeUnseen.length > 0) {
            htmlParts.push(`
                <div class="space-y-2.5">
                    <div class="flex items-center justify-between">
                        <h4 class="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                            <i class="fa-solid fa-circle-dot text-emerald-600 mr-1"></i>${escapeHtml(activeLabel)} (${activeUnseen.length})
                        </h4>
                    </div>
                    ${renderIntimationListHtml(activeUnseen)}
                </div>
            `);
        }

        if (otherBySub.size > 0) {
            const rows = Array.from(otherBySub.entries()).map(([subKey, list]) => {
                const lbl = MIQAAT_SUBHEADER_LABELS[subKey] || subKey;
                return `
                    <div class="bg-white rounded-xl border border-amber-200 p-3 flex items-center justify-between gap-3 shadow-xs">
                        <div>
                            <div class="text-sm font-extrabold text-gray-900">${escapeHtml(lbl)}</div>
                            <div class="text-xs text-amber-800 font-semibold">${list.length} unseen intimation${list.length === 1 ? '' : 's'}</div>
                        </div>
                        <button type="button" onclick="window.MiqaatModule.closeModal('miqaatIntimationModal'); window.MiqaatModule.switchSubTab('${subKey}');"
                            class="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-700 text-white hover:bg-emerald-800 shrink-0 shadow-xs">
                            Open ${escapeHtml(lbl)} <i class="fa-solid fa-arrow-right ml-1"></i>
                        </button>
                    </div>
                `;
            }).join('');
            htmlParts.push(`
                <div class="space-y-2 ${activeUnseen.length > 0 ? 'pt-3 border-t border-gray-200' : ''}">
                    <h4 class="text-xs font-extrabold uppercase tracking-wider text-amber-900">
                        <i class="fa-solid fa-layer-group text-amber-600 mr-1"></i>Pending Sub-Header Intimations
                    </h4>
                    ${rows}
                </div>
            `);
        }

        bodyEl.innerHTML = htmlParts.join('');
        modalEl.classList.remove('hidden');

        // Mark ONLY the currently displayed active sub-header intimations as seen.
        // Other sub-headers stay unseen until the user opens each specific sub-header!
        if (activeUnseen.length > 0 && typeof bridge.markNotificationsSeen === 'function') {
            await bridge.markNotificationsSeen(activeUnseen.map(n => n.id));
            updateNotificationBadges();
        }
    }

    async function openSubHeaderIntimationsIfAny(subHeaderKey) {
        ensureModalsMounted();
        const bridge = getBridge();
        if (!bridge || typeof bridge.getUnseenNotifications !== 'function') return;

        const unseen = bridge.getUnseenNotifications(subHeaderKey) || [];
        updateNotificationBadges();
        if (unseen.length === 0) return;

        const modalEl = document.getElementById('miqaatIntimationModal');
        const titleEl = document.getElementById('miqaatIntimationTitle');
        const subEl = document.getElementById('miqaatIntimationSubtitle');
        const bodyEl = document.getElementById('miqaatIntimationBody');
        if (!modalEl || !bodyEl) return;

        const label = MIQAAT_SUBHEADER_LABELS[subHeaderKey] || subHeaderKey;
        titleEl.innerHTML = `<i class="fa-solid fa-bell text-amber-300"></i> <span>${escapeHtml(label)} — Intimation${unseen.length === 1 ? '' : 's'} (${unseen.length})</span>`;
        subEl.textContent = `Specific updates recorded under ${label}.`;
        bodyEl.innerHTML = `<div class="space-y-2.5">${renderIntimationListHtml(unseen)}</div>`;
        modalEl.classList.remove('hidden');

        if (typeof bridge.markNotificationsSeen === 'function') {
            await bridge.markNotificationsSeen(unseen.map(n => n.id));
            updateNotificationBadges();
        }
    }

    function onRealtimeNotificationsUpdated() {
        updateNotificationBadges();
        const mod = document.getElementById('module-miqaat');
        if (!mod || mod.classList.contains('hidden')) return;
        const formModal = document.getElementById('miqaatFormModal');
        const intModal = document.getElementById('miqaatIntimationModal');
        if ((formModal && !formModal.classList.contains('hidden')) || (intModal && !intModal.classList.contains('hidden'))) return;
        openSubHeaderIntimationsIfAny(activeSubTab);
    }

    window.MiqaatModule = {
        render: function () {
            renderActiveTab();
            updateNotificationBadges();
        },
        onModuleOpened: function (forceRefresh = true) {
            openModuleEntryIntimations(forceRefresh);
        },
        onRealtimeNotificationsUpdated,
        updateNotificationBadges,
        onDataUpdated: function () {
            const mod = document.getElementById('module-miqaat');
            if (mod && !mod.classList.contains('hidden')) {
                renderActiveTab();
                updateNotificationBadges();
            }
        },
        switchSubTab: function (tabKey) {
            activeSubTab = tabKey;
            updateSubTabButtonStyles();
            renderActiveTab();
            openSubHeaderIntimationsIfAny(tabKey);
        },
        closeModal,

        // Dashboard
        openVenueModal,
        updateVenueCount,
        deleteVenue,
        openTimetableModal,
        deleteTimetableRow,

        // Checklist
        setChecklistFilter: function (key, val) {
            if (key === 'search') checklistSearch = val;
            if (key === 'status') checklistStatusFilter = val;
            if (key === 'priority') checklistPriorityFilter = val;
            renderActiveTab();
        },
        openChecklistOverviewModal,
        setChecklistOverviewSearch,
        openChecklistModal,
        updateChecklistField,
        reassignChecklistTask,
        deleteChecklistTask,
        handleChecklistImport,
        downloadChecklistTemplate,

        // Miqaat Events Details
        setEventsDetailsSearch: function (val) {
            eventsDetailsSearch = val;
            renderActiveTab();
        },
        openEventDetailModal,
        toggleEventDetailDone,
        deleteEventDetailRow,

        // Budget
        setBudgetFilter: function (key, val) {
            if (key === 'search') budgetSearch = val;
            if (key === 'category') budgetCategoryFilter = val;
            renderActiveTab();
        },
        toggleBudgetCategoryFilter: function (cat) {
            budgetCategoryFilter = budgetCategoryFilter === cat ? '' : cat;
            renderActiveTab();
        },
        openAddBudgetCategoryModal,
        updateBudgetCategory,
        openBudgetRowModal,
        deleteBudgetRow,
        openFullBudgetModal,
        updateFullBudgetCell,
        addFullBudgetDraftRow,
        removeFullBudgetDraftRow,
        saveFullBudgetGrid,
        openBudgetAnalysisModal,
        setBudgetChartType,

        // Daily Events
        openDailyEventModal,
        deleteDailyEvent,
        openLastYearEventsModal,
        setLastYearModalMode
    };
})();