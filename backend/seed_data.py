"""Sample data for seeding the Archi recruitment portal."""
from datetime import datetime, timezone, timedelta

# Real positions from https://archiindonesia.com/career/
SAMPLE_JOBS = [
    {
        "title": "Resource Development Project Geologist Supt",
        "code": "RDPGS/IV/26",
        "company": "PT Archi Indonesia Tbk",
        "location": "Toka Tindung Site, North Sulawesi",
        "type": "Full-time",
        "category": "Geology & Exploration",
        "salary_range": "Negotiable",
        "description": (
            "Lead the Resource Development Project as Geologist Superintendent at the Toka Tindung Gold Mine. "
            "You will oversee resource modelling, exploration drilling programs and resource-to-reserve conversion for "
            "ongoing underground project development. Work alongside senior technical experts with extensive experience "
            "in exploration and production of precious metals to support Archi's mission of sustainable, cost-efficient growth."
        ),
        "requirements": (
            "- Bachelor's degree in Geology or related discipline\n"
            "- 8+ years in epithermal gold deposit exploration / resource definition\n"
            "- Experience with Leapfrog Geo, Datamine, Surpac or Vulcan\n"
            "- JORC / KCMI resource estimation experience\n"
            "- Strong leadership and willingness to be based at Toka Tindung Site"
        ),
    },
    {
        "title": "UG Electric Specialist",
        "code": "UES/III/26",
        "company": "PT Archi Indonesia Tbk",
        "location": "Toka Tindung Site, North Sulawesi",
        "type": "Full-time",
        "category": "Electrical & Instrumentation",
        "salary_range": "Negotiable",
        "description": (
            "Specialist responsible for electrical systems supporting underground mining operations at Toka Tindung. "
            "Maintain and commission high/low voltage equipment, ensure compliance with mining electrical regulations, "
            "and troubleshoot UG power distribution."
        ),
        "requirements": (
            "- Bachelor's degree in Electrical Engineering\n"
            "- 5+ years underground mining electrical experience\n"
            "- Familiar with HV/LV distribution, MCC, VFD, PLC\n"
            "- POU/POM/POP certification preferred\n"
            "- Strong commitment to safety and willingness to work site-based roster"
        ),
    },
    {
        "title": "UG Production, D&B and Ventilation Engineer",
        "code": "UPDBVE/III/26",
        "company": "PT Archi Indonesia Tbk",
        "location": "Toka Tindung Site, North Sulawesi",
        "type": "Full-time",
        "category": "Mining Engineering",
        "salary_range": "Negotiable",
        "description": (
            "Engineer driving underground production, drill & blast design and ventilation planning. You will optimise "
            "ore extraction rates, design blast patterns and maintain a safe, healthy underground environment through "
            "primary and auxiliary ventilation design."
        ),
        "requirements": (
            "- Bachelor's degree in Mining Engineering\n"
            "- 5+ years underground production / D&B / ventilation experience\n"
            "- Familiar with Deswik / Ventsim / iRing\n"
            "- POP certification\n"
            "- Strong analytical and communication skills"
        ),
    },
    {
        "title": "UG Surveyor",
        "code": "US/III/26",
        "company": "PT Archi Indonesia Tbk",
        "location": "Toka Tindung Site, North Sulawesi",
        "type": "Full-time",
        "category": "Survey",
        "salary_range": "Negotiable",
        "description": (
            "Provide accurate underground survey control, as-built surveys, volumetric calculations and survey support "
            "for mining engineering and geology teams at the Toka Tindung underground project."
        ),
        "requirements": (
            "- Diploma or Bachelor's degree in Geodetic / Survey Engineering\n"
            "- 4+ years underground mining survey experience\n"
            "- Proficient with Leica/Trimble total stations and gyro theodolite\n"
            "- Skilled in AutoCAD and Surpac/Deswik\n"
            "- Site-based roster"
        ),
    },
    {
        "title": "Sr. Maintenance Instrument and Control System Engineer",
        "code": "SMICSE/III/26",
        "company": "PT Archi Indonesia Tbk",
        "location": "Toka Tindung Site, North Sulawesi",
        "type": "Full-time",
        "category": "Maintenance & Reliability",
        "salary_range": "Negotiable",
        "description": (
            "Senior engineer leading maintenance of instrument and control systems across the processing plant. "
            "Improve reliability, develop preventive maintenance strategies for DCS/PLC/SCADA, and lead a small team."
        ),
        "requirements": (
            "- Bachelor's degree in Instrumentation / Control / Electrical Engineering\n"
            "- 8+ years in mineral processing maintenance\n"
            "- Strong DCS (Yokogawa / ABB), PLC (Allen-Bradley / Siemens) skills\n"
            "- Experience leading PM/PdM programs\n"
            "- Team leadership"
        ),
    },
    {
        "title": "Civil & Structural Project Engineer",
        "code": "CSPE/III/26",
        "company": "PT Archi Indonesia Tbk",
        "location": "Toka Tindung Site, North Sulawesi",
        "type": "Full-time",
        "category": "Civil Engineering",
        "salary_range": "Negotiable",
        "description": (
            "Lead civil & structural design and construction supervision for the new underground mining project, "
            "including portals, surface facilities, foundations and concrete works."
        ),
        "requirements": (
            "- Bachelor's degree in Civil / Structural Engineering\n"
            "- 6+ years in mining / heavy industry civil projects\n"
            "- Proficient with STAAD.Pro, SAP2000, AutoCAD Civil 3D\n"
            "- Project management exposure\n"
            "- Willing to be site-based"
        ),
    },
    {
        "title": "Mechanical Project Engineer",
        "code": "MPE/III/26",
        "company": "PT Archi Indonesia Tbk",
        "location": "Toka Tindung Site, North Sulawesi",
        "type": "Full-time",
        "category": "Mechanical Engineering",
        "salary_range": "Negotiable",
        "description": (
            "Project engineer responsible for mechanical design, equipment specification, procurement and installation "
            "supervision for the Toka Tindung underground project."
        ),
        "requirements": (
            "- Bachelor's degree in Mechanical Engineering\n"
            "- 5+ years in mining / processing plant projects\n"
            "- Familiar with rotating equipment, conveyors, hydraulics\n"
            "- AutoCAD / Inventor / SolidWorks\n"
            "- Strong vendor and contractor management"
        ),
    },
    {
        "title": "Senior Mechanical Project Engineer",
        "code": "SMPE/III/26",
        "company": "PT Archi Indonesia Tbk",
        "location": "Toka Tindung Site, North Sulawesi",
        "type": "Full-time",
        "category": "Mechanical Engineering",
        "salary_range": "Negotiable",
        "description": (
            "Senior engineer overseeing mechanical scope for the underground project — from FEED through commissioning. "
            "Mentor junior engineers, manage interface with civil/electrical disciplines, and ensure delivery to schedule."
        ),
        "requirements": (
            "- Bachelor's degree in Mechanical Engineering\n"
            "- 10+ years in mining / processing capital projects\n"
            "- Demonstrated leadership of mechanical packages > USD 10M\n"
            "- Strong knowledge of API/ASME codes\n"
            "- Excellent communication"
        ),
    },
    {
        "title": "Senior Process Project Engineer",
        "code": "SPPE/III/26",
        "company": "PT Archi Indonesia Tbk",
        "location": "Toka Tindung Site, North Sulawesi",
        "type": "Full-time",
        "category": "Process Engineering",
        "salary_range": "Negotiable",
        "description": (
            "Senior process engineer responsible for process design optimisation, mass/energy balance, equipment sizing "
            "and process flow improvements for the 3.6 Mtpa processing plant and underground project."
        ),
        "requirements": (
            "- Bachelor's degree in Chemical / Metallurgical / Process Engineering\n"
            "- 10+ years in gold processing (CIL / CIP / Flotation / Refining)\n"
            "- Strong simulation skills (METSIM / HSC / Aspen)\n"
            "- Familiar with cyanide handling and INC code\n"
            "- Site experience preferred"
        ),
    },
    {
        "title": "HR Business Partner - Jakarta HQ",
        "code": "HRBP/II/26",
        "company": "PT Archi Indonesia Tbk",
        "location": "Jakarta",
        "type": "Full-time",
        "category": "Human Capital",
        "salary_range": "Negotiable",
        "description": (
            "HR Business Partner supporting corporate functions at Jakarta HQ. Drive talent management, organisation "
            "development and employee engagement initiatives in line with the Company's mission to place the Right "
            "People in the Right Positions."
        ),
        "requirements": (
            "- Bachelor's degree in Psychology / Management / HRM\n"
            "- 6+ years HRBP experience, ideally in mining / resources\n"
            "- Strong stakeholder management\n"
            "- Familiar with Indonesian labour law\n"
            "- Excellent Bahasa Indonesia & English"
        ),
    },
]


# Dummy applicants — Indonesian names, realistic CV content. Each tuple:
# (account_email, account_password, account_name, account_phone,
#  job_code_to_apply, form_full_name, form_email, form_phone,
#  experience_years, cover_letter, cv_text, status, days_ago, run_ai)
SAMPLE_APPLICANTS = [
    {
        "account": {
            "email": "aditya.pratama@example.com",
            "password": "applicant123",
            "name": "Aditya Pratama, M.Sc.",
            "phone": "+62-812-3456-7891",
        },
        "job_code": "RDPGS/IV/26",
        "form": {
            "full_name": "Aditya Pratama, M.Sc.",
            "email": "aditya.pratama@example.com",
            "phone": "+62-812-3456-7891",
            "experience_years": 11,
            "cover_letter": (
                "Dear Archi Indonesia Hiring Team,\n\n"
                "I am applying for the Resource Development Project Geologist Superintendent position. "
                "Over the last 11 years I have led resource definition programmes for two epithermal gold "
                "deposits in Sulawesi and Halmahera, totalling more than 2.5 Moz Au resource conversion. "
                "I am familiar with the Toka Tindung district geology and have published two papers on "
                "low-sulphidation vein systems. I would be honoured to bring my Leapfrog Geo, Datamine "
                "and KCMI experience to your underground project.\n\nSincerely,\nAditya Pratama"
            ),
        },
        "cv_text": (
            "ADITYA PRATAMA, M.Sc.\n"
            "Senior Resource Geologist\n"
            "Email: aditya.pratama@example.com  |  Phone: +62-812-3456-7891  |  Manado, Indonesia\n\n"
            "PROFILE\n"
            "Resource geologist with 11 years of experience in epithermal gold exploration and resource modelling "
            "across Indonesia (North Sulawesi, Halmahera, West Nusa Tenggara). KCMI Competent Person (Reg. No 1234) "
            "and JORC Practitioner. Proven track record of converting > 2.5 Moz Au Inferred to Indicated/Measured.\n\n"
            "EDUCATION\n"
            "- M.Sc. Economic Geology, University of Tasmania (CODES) — 2014\n"
            "- B.Sc. Geological Engineering, ITB Bandung — 2011 (GPA 3.71)\n\n"
            "PROFESSIONAL EXPERIENCE\n"
            "Senior Resource Geologist | PT Halmahera Persada Lygend — 2020-Present\n"
            "  • Led resource development for a low-sulphidation epithermal Au-Ag vein system; converted 1.2 Moz Au.\n"
            "  • Designed and managed > 80,000 m of underground & surface drilling programs.\n"
            "  • Built block models in Leapfrog Geo + Datamine Studio RM; QA/QC on 25k samples.\n"
            "  • Authored two KCMI-compliant Mineral Resource Statements.\n\n"
            "Project Geologist | PT Nusa Halmahera Minerals — 2016-2020\n"
            "  • Resource definition drilling at the Gosowong and Toguraci underground mines.\n"
            "  • Stope reconciliation, grade-control programmes.\n\n"
            "Mine Geologist | PT Bumi Suksesindo — 2014-2016\n"
            "  • Day-to-day pit geology, ore control, drone-based mapping at Tujuh Bukit Au project.\n\n"
            "Junior Geologist | PT Aneka Tambang (ANTAM) — 2011-2014\n\n"
            "TECHNICAL SKILLS\n"
            "Leapfrog Geo (expert), Datamine Studio RM, Surpac, Vulcan, ArcGIS, MapInfo Discover, MicroMine, "
            "QA/QC databases (acQuire), Snowden Supervisor.\n\n"
            "CERTIFICATIONS\n"
            "- KCMI Competent Person (PERHAPI)\n"
            "- JORC Member - AusIMM\n"
            "- POP Certificate (ESDM)\n\n"
            "PUBLICATIONS\n"
            "- Pratama A., et al. (2022) — Low-sulphidation epithermal vein architectures of Halmahera. PROCEEDINGS PERHAPI.\n"
            "- Pratama A., (2019) — QAQC strategies for narrow-vein epithermal deposits.\n\n"
            "LANGUAGES: Bahasa Indonesia (native), English (professional)."
        ),
        "status": "review",
        "days_ago": 4,
        "run_ai": True,
    },
    {
        "account": {
            "email": "budi.santoso@example.com",
            "password": "applicant123",
            "name": "Budi Santoso, S.T.",
            "phone": "+62-813-9876-5432",
        },
        "job_code": "UPDBVE/III/26",
        "form": {
            "full_name": "Budi Santoso, S.T.",
            "email": "budi.santoso@example.com",
            "phone": "+62-813-9876-5432",
            "experience_years": 7,
            "cover_letter": (
                "I am writing to express my strong interest in the UG Production, D&B and Ventilation Engineer "
                "role at Toka Tindung. My 7 years at PT J Resources Bolaang Mongondow have been spent commissioning "
                "underground long-hole stoping operations, designing development & production blasts, and running "
                "Ventsim ventilation models. I hold POP certification and am ready to relocate to North Sulawesi."
            ),
        },
        "cv_text": (
            "BUDI SANTOSO, S.T.\n"
            "Underground Mining Engineer (Production / D&B / Ventilation)\n"
            "Email: budi.santoso@example.com  |  Phone: +62-813-9876-5432  |  Manado, Indonesia\n\n"
            "PROFILE\n"
            "Underground mining engineer with 7 years' experience in development & production planning, drill & blast "
            "design, and mine ventilation in narrow vein gold operations. POP-certified, experienced in long-hole "
            "open stoping and cut-and-fill.\n\n"
            "EDUCATION\n"
            "- B.Eng. Mining Engineering, Universitas Pembangunan Nasional (UPN) Yogyakarta — 2018 (GPA 3.55)\n\n"
            "EXPERIENCE\n"
            "Senior UG Engineer | PT J Resources Bolaang Mongondow — 2022-Present\n"
            "  • Designed long-hole open stope patterns averaging 3,800 t / blast.\n"
            "  • Led primary ventilation upgrade (auxiliary fans, regulators) — heat stress reduction.\n"
            "  • Achieved 12% improvement in metres-per-shift through cycle time optimisation.\n"
            "Mining Engineer | PT Agincourt Resources (Martabe) — 2020-2022 (transition to UG study)\n"
            "  • Detailed mine design (Deswik) for proposed underground extension.\n"
            "  • Ventilation modelling in Ventsim Visual.\n\n"
            "Graduate Mining Engineer | PT Freeport Indonesia — 2018-2020\n"
            "  • DOZ block-cave underground rotation. Drift design, blast design.\n\n"
            "SKILLS\n"
            "Deswik CAD/IS, Surpac, Ventsim Visual, JK Simblast, AutoCAD, MS Project, basic Python.\n"
            "Strong knowledge of cut-and-fill, long-hole open stoping, paste fill operations.\n\n"
            "CERTIFICATIONS\n"
            "- POP — KemenESDM (2021)\n"
            "- First Class Mine Manager (in progress)\n"
            "- Blasting Engineer (PT2) — Polri/ESDM\n\n"
            "LANGUAGES: Bahasa Indonesia (native), English (fluent)."
        ),
        "status": "interview",
        "days_ago": 10,
        "run_ai": True,
    },
    {
        "account": {
            "email": "siti.nurhaliza@example.com",
            "password": "applicant123",
            "name": "Siti Nurhaliza, S.T.",
            "phone": "+62-857-1234-9876",
        },
        "job_code": "CSPE/III/26",
        "form": {
            "full_name": "Siti Nurhaliza, S.T.",
            "email": "siti.nurhaliza@example.com",
            "phone": "+62-857-1234-9876",
            "experience_years": 6,
            "cover_letter": (
                "I am excited to apply for the Civil & Structural Project Engineer position. My six years at "
                "Hutama Karya Infrastruktur covered design and supervision of heavy industrial foundations, "
                "RC tanks, and steel structures. I am skilled in STAAD.Pro, ETABS and AutoCAD Civil 3D, with "
                "extensive experience handling reinforced concrete works for processing plants."
            ),
        },
        "cv_text": (
            "SITI NURHALIZA, S.T., M.T.\n"
            "Civil & Structural Engineer\n"
            "Email: siti.nurhaliza@example.com  |  Phone: +62-857-1234-9876  |  Jakarta, Indonesia\n\n"
            "PROFILE\n"
            "Civil & structural engineer with 6 years' experience in heavy industrial and mining-related projects. "
            "Specialised in reinforced concrete foundations, steel structures, retaining walls, and project "
            "supervision. Certified SKA Madya (Indonesian Society of Civil Engineers).\n\n"
            "EDUCATION\n"
            "- M.T. Structural Engineering, Institut Teknologi Bandung — 2021\n"
            "- B.Eng. Civil Engineering, Universitas Diponegoro — 2019 (cum laude, GPA 3.74)\n\n"
            "EXPERIENCE\n"
            "Civil Project Engineer | PT Hutama Karya Infrastruktur — 2021-Present\n"
            "  • Project lead for civil works on a coal-fired power plant — RC foundations, conveyor structures.\n"
            "  • Supervised contractor scope of USD 4M, finished 8% under budget.\n"
            "Civil Engineer | PT Wijaya Karya Bangunan Gedung — 2019-2021\n"
            "  • RC structural design of mid-rise commercial buildings, ETABS/SAP2000.\n\n"
            "SKILLS\n"
            "STAAD.Pro, ETABS, SAP2000, AutoCAD Civil 3D, Tekla Structures, Revit, Primavera P6, Microsoft Project.\n"
            "Standards: SNI 2847, SNI 1726, AISC 360, ACI 318.\n\n"
            "CERTIFICATIONS\n"
            "- SKA Madya Civil Structure (LPJK)\n"
            "- K3 Konstruksi (Kemnaker)\n\n"
            "LANGUAGES: Bahasa Indonesia (native), English (professional)."
        ),
        "status": "pending",
        "days_ago": 2,
        "run_ai": False,
    },
    {
        "account": {
            "email": "rian.permana@example.com",
            "password": "applicant123",
            "name": "Rian Permana, S.T.",
            "phone": "+62-821-2244-6688",
        },
        "job_code": "MPE/III/26",
        "form": {
            "full_name": "Rian Permana, S.T.",
            "email": "rian.permana@example.com",
            "phone": "+62-821-2244-6688",
            "experience_years": 5,
            "cover_letter": (
                "I would like to apply for the Mechanical Project Engineer role. I have spent five years at PT Petrosea "
                "designing and commissioning mechanical packages for mineral processing plants, including conveyors, "
                "crushers and pumping systems. I'm familiar with API and ASME codes and ready to be site-based."
            ),
        },
        "cv_text": (
            "RIAN PERMANA, S.T.\n"
            "Mechanical Project Engineer\n"
            "Email: rian.permana@example.com  |  Phone: +62-821-2244-6688  |  Balikpapan, Indonesia\n\n"
            "PROFILE\n"
            "Mechanical engineer with 5 years' experience in mining and mineral processing projects. Skilled in "
            "rotating equipment, fixed equipment, piping and bulk material handling.\n\n"
            "EDUCATION\n"
            "- B.Eng. Mechanical Engineering, Universitas Gadjah Mada — 2020 (GPA 3.62)\n\n"
            "EXPERIENCE\n"
            "Mechanical Engineer | PT Petrosea Tbk — 2022-Present\n"
            "  • Detailed design and procurement of conveyors, crushers and slurry pumps for nickel processing plant.\n"
            "  • Coordinated with civil/electrical/process for an EPC package worth USD 18M.\n"
            "Junior Mechanical Engineer | PT Wijaya Karya Industri & Konstruksi — 2020-2022\n"
            "  • Pressure vessel design (ASME VIII Div.1), pipe stress analysis with CAESAR II.\n\n"
            "SKILLS\n"
            "AutoCAD, Inventor, SolidWorks, ANSYS basics, CAESAR II, COMPRESS, MS Project. "
            "Knowledge of API 610, API 650, ASME B31.3, ASME VIII.\n\n"
            "CERTIFICATIONS\n"
            "- K3 Migas Tier 1\n"
            "- Certified Welding Inspector (CSWIP 3.1, in progress)\n\n"
            "LANGUAGES: Bahasa Indonesia (native), English (professional)."
        ),
        "status": "pending",
        "days_ago": 1,
        "run_ai": False,
    },
    {
        "account": {
            "email": "lina.widyaningrum@example.com",
            "password": "applicant123",
            "name": "Lina Widyaningrum, S.T., M.Sc.",
            "phone": "+62-878-5566-1122",
        },
        "job_code": "SPPE/III/26",
        "form": {
            "full_name": "Lina Widyaningrum, S.T., M.Sc.",
            "email": "lina.widyaningrum@example.com",
            "phone": "+62-878-5566-1122",
            "experience_years": 12,
            "cover_letter": (
                "I am applying for the Senior Process Project Engineer position. Over twelve years I have led process "
                "design for three operating gold plants in Indonesia (CIL + Merrill-Crowe). I have simulated and "
                "commissioned > 2 Mtpa expansions and am familiar with cyanide management under the INC Code. I look "
                "forward to contributing to Archi's 3.6 Mtpa processing operation."
            ),
        },
        "cv_text": (
            "LINA WIDYANINGRUM, S.T., M.Sc.\n"
            "Senior Process / Metallurgical Engineer\n"
            "Email: lina.widyaningrum@example.com  |  Phone: +62-878-5566-1122  |  Jakarta, Indonesia\n\n"
            "PROFILE\n"
            "Senior metallurgist with 12 years' experience in gold processing. Specialist in CIL / CIP / Merrill-Crowe, "
            "elution, electrowinning, refining. Holder of POU and POM certifications.\n\n"
            "EDUCATION\n"
            "- M.Sc. Mineral Processing, University of Queensland (JKMRC) — 2017\n"
            "- B.Eng. Chemical Engineering, ITB Bandung — 2013 (GPA 3.68)\n\n"
            "EXPERIENCE\n"
            "Senior Process Engineer | PT Agincourt Resources (Martabe) — 2020-Present\n"
            "  • Led 2 Mtpa to 5.5 Mtpa CIL expansion: equipment sizing, mass balance, commissioning.\n"
            "  • Reduced reagent consumption (NaCN, lime) by 9% via process control improvement.\n"
            "  • Cyanide Code Recertification 2023.\n"
            "Process Engineer | PT Nusa Halmahera Minerals (Gosowong) — 2016-2020\n"
            "  • Day-to-day metallurgical accounting, plant troubleshooting.\n"
            "Junior Process Engineer | PT Newmont Nusa Tenggara — 2013-2016\n\n"
            "SKILLS\n"
            "METSIM, HSC Chemistry, Aspen Plus (basic), JKSimMet, MS Excel/VBA, PI System.\n"
            "Process: CIL/CIP, Merrill-Crowe, gravity, flotation, refining, leach test design.\n\n"
            "CERTIFICATIONS\n"
            "- POU & POM (KemenESDM)\n"
            "- INC Code Lead Auditor — IGGN\n"
            "- Six Sigma Green Belt\n\n"
            "PUBLICATIONS\n"
            "Widyaningrum L., (2021) — Optimisation of refractory ore pre-treatment, Hydrometallurgy Symposium AusIMM.\n\n"
            "LANGUAGES: Bahasa Indonesia (native), English (fluent), Mandarin (conversational)."
        ),
        "status": "accepted",
        "days_ago": 21,
        "run_ai": True,
    },
    {
        "account": {
            "email": "andika.firmansyah@example.com",
            "password": "applicant123",
            "name": "Andika Firmansyah",
            "phone": "+62-852-7788-9900",
        },
        "job_code": "US/III/26",
        "form": {
            "full_name": "Andika Firmansyah",
            "email": "andika.firmansyah@example.com",
            "phone": "+62-852-7788-9900",
            "experience_years": 4,
            "cover_letter": (
                "I have spent the past four years doing underground survey work at PT Antam Pongkor. I am proficient "
                "with Leica TM30 total stations, gyro-theodolite alignment, and Surpac. I would welcome the chance "
                "to bring this experience to the Toka Tindung underground project."
            ),
        },
        "cv_text": (
            "ANDIKA FIRMANSYAH\n"
            "Underground Mine Surveyor\n"
            "Email: andika.firmansyah@example.com  |  Phone: +62-852-7788-9900  |  Bogor, Indonesia\n\n"
            "PROFILE\n"
            "Underground mine surveyor with 4 years' experience at narrow-vein gold operations.\n\n"
            "EDUCATION\n"
            "- Diploma III Geodetic Engineering, ITB Bandung — 2021\n\n"
            "EXPERIENCE\n"
            "Mine Surveyor | PT Aneka Tambang Tbk (Pongkor UBPE) — 2021-Present\n"
            "  • Daily survey control for the Pongkor underground gold operation.\n"
            "  • Gyro-theodolite primary control extension.\n"
            "  • Volumetric calculations and as-built reporting.\n\n"
            "SKILLS\n"
            "Leica TM30/TS16, Trimble S7, gyro theodolite alignment, Surpac, AutoCAD, Deswik basics.\n\n"
            "CERTIFICATIONS\n"
            "- POP (KemenESDM)\n\n"
            "LANGUAGES: Bahasa Indonesia (native), English (intermediate)."
        ),
        "status": "rejected",
        "days_ago": 14,
        "run_ai": True,
    },
]
