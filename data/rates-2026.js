/* =========================================================================
   statelinecalc.com — TAX RATE DATA, TAX YEAR 2026
   -------------------------------------------------------------------------
   EVERY NUMBER IN THIS FILE CARRIES ITS SOURCE AND THE DATE IT WAS READ.
   A number without a source is considered wrong and must not ship.

   Verified 2026-08-22 by reading the official pages listed below.
   Re-verify every January. These figures change every year.
   ========================================================================= */

const RATES_2026 = {

  meta: {
    taxYear: 2026,
    verifiedOn: "2026-08-22",
    reviewDue: "2027-01-15"
  },

  /* -----------------------------------------------------------------------
     FEDERAL INCOME TAX — tax year 2026
     Source: IRS, "IRS releases tax inflation adjustments for tax year 2026,
     including amendments from the One, Big, Beautiful Bill" (Rev. Proc. 2025-32)
     https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill
     Read 2026-08-22.
     ----------------------------------------------------------------------- */
  federal: {
    standardDeduction: {
      single: 16100,
      marriedJoint: 32200,
      headOfHousehold: 24150
    },
    // [upper bound of the band, marginal rate]. Infinity closes the top band.
    brackets: {
      single: [
        [12400, 0.10],
        [50400, 0.12],
        [105700, 0.22],
        [201775, 0.24],
        [256225, 0.32],
        [640600, 0.35],
        [Infinity, 0.37]
      ],
      marriedJoint: [
        [24800, 0.10],
        [100800, 0.12],
        [211400, 0.22],
        [403550, 0.24],
        [512450, 0.32],
        [768700, 0.35],
        [Infinity, 0.37]
      ],
      /* Added 2026-08-27. The form has always offered "Head of household",
         but this table was missing, so the engine silently fell back to the
         single bands and overstated federal tax for every HoH visitor.
         Read verbatim from Rev. Proc. 2025-32, TABLE 2 - Section 1(j)(2)(B),
         "Heads of Households". Note the thresholds are NOT the single ones:
         $201,750 and $256,200 here, against $201,775 and $256,225 for single. */
      headOfHousehold: [
        [17700, 0.10],
        [67450, 0.12],
        [105700, 0.22],
        [201750, 0.24],
        [256200, 0.32],
        [640600, 0.35],
        [Infinity, 0.37]
      ]
    }
  },

  /* -----------------------------------------------------------------------
     FICA — Social Security and Medicare
     Source: IRS Topic no. 751, "Social Security and Medicare withholding rates"
     https://www.irs.gov/taxtopics/tc751 — read 2026-08-22, verbatim:
       "The current tax rate for Social Security is 6.2% for the employer and
        6.2% for the employee"
       "The current rate for Medicare is 1.45% for the employer and 1.45% for
        the employee"
       "For earnings in 2026, this base limit is $184,500"
       "the 0.9% Additional Medicare tax on an individual's wages paid in
        excess of $200,000"
     Cross-checked against SSA's contribution and benefit base for 2026
     ($184,500) — two independent official sources agree.
     ----------------------------------------------------------------------- */
  fica: {
    socialSecurity: { rate: 0.062, wageBase: 184500 },
    medicare: { rate: 0.0145 },
    additionalMedicare: { rate: 0.009, threshold: 200000 }
  },

  /* -----------------------------------------------------------------------
     WASHINGTON STATE
     ----------------------------------------------------------------------- */
  states: {
    washington: {
      name: "Washington",
      abbr: "WA",

      // Washington levies no personal income tax. This is the whole reason
      // WA take-home pay is unusually high, and it is the single most
      // citable fact on the page.
      incomeTax: { hasIncomeTax: false },

      /* Paid Family and Medical Leave.
         Source: Washington State Employment Security Department news release,
         "Paid Family & Medical Leave premium rate increases to 1.13% in 2026"
         https://esd.wa.gov/about-us/news-release/2025/paid-family-medical-leave-premium-rate-increases-113-2026
         Read 2026-08-22, verbatim: "The premium rate will be 1.13%." and
         "employees will pay 71.43%."
         The premium applies to gross wages up to the Social Security cap
         ($184,500 in 2026), per paidleave.wa.gov.
         Employee effective rate = 1.13% x 71.43% = 0.807159% */
      paidLeave: {
        totalRate: 0.0113,
        employeeShare: 0.7143,
        get employeeRate() { return this.totalRate * this.employeeShare; },
        wageCap: 184500
      },

      /* WA Cares Fund — long-term care.
         Source: wacaresfund.wa.gov (employer information).
         Read 2026-08-22: 0.58% of gross wages, employee-paid, NO wage cap.
         Note: some workers hold an approved exemption. The calculator lets
         the user switch this off rather than assuming. */
      waCares: {
        rate: 0.0058,
        wageCap: null,
        exemptionPossible: true
      }
    },

    /* -----------------------------------------------------------------------
       NEVADA — added 2026-08-27
       The point of this page: Nevada withholds NOTHING at state level. Not
       even the payroll programs that make Washington's "no income tax"
       claim only half true. Three official sources read on 2026-08-27:

       1. No personal income tax, and it is constitutional, not statutory.
          tax.nv.gov, "Income Tax in Nevada", verbatim:
          "Nevada residents do not pay state tax on income earned from
           salaries, wages, or similar compensation." and "The State of
           Nevada does not impose a state income tax on individuals".
          Nevada Constitution, Article 10, Section 1, subsection 9:
          "No income tax shall be levied upon the wages or personal income
           of natural persons." Read via FindLaw's text of the article on
          2026-08-27; leg.state.nv.us refuses automated requests (HTTP 403).
          The same article permits taxing business income, which is how the
          Modified Business Tax below coexists with it.

       2. Modified Business Tax — EMPLOYER only, never withheld from wages.
          tax.nv.gov, "Modified Business Tax": "Every employer who is subject
          to Nevada Unemployment Compensation Law (NRS 612) is also subject to
          the Modified Business Tax on total gross wages." General business
          rate 1.17% since 2023-07-01, first $50,000 of wages non-taxable.
          It is a tax ON the employer, not a deduction FROM the employee.

       3. Unemployment insurance — EMPLOYER only.
          detr.nv.gov: employer rate 2.95% of wages up to the taxable limit
          for new employers, plus 0.05% Career Enhancement Program. Nothing
          comes out of the employee's side.

       Consequence for the engine: no paidLeave object, no waCares object.
       computeAnnual already guards on both, so a Nevada paycheck is federal
       income tax + Social Security + Medicare, and nothing else.
       ----------------------------------------------------------------------- */
    nevada: {
      name: "Nevada",
      abbr: "NV",
      incomeTax: { hasIncomeTax: false }
    },

    /* -----------------------------------------------------------------------
       TEXAS - added 2026-08-27.

       Texas takes nothing out of a paycheck, and unlike most no-tax states it
       is not a matter of policy that a future legislature could reverse. It is
       written into the state constitution. Every line below was read verbatim
       on statutes.capitol.texas.gov on 2026-08-27, in a real browser: the site
       serves a JavaScript shell, so plain fetching returns byte-identical
       files for different laws and proves nothing.

       1. No individual income tax - CONSTITUTIONAL, not statutory.
          Texas Constitution, Article 8, Section 24-a, "INDIVIDUAL INCOME TAX
          PROHIBITED": "The legislature may not impose a tax on the net incomes
          of individuals, including an individual's share of partnership and
          unincorporated association income." (Added Nov. 5, 2019.)
          Section 24, which had merely required a referendum, was repealed the
          same day. The ban is now flat.

       2. No capital gains tax - added very recently.
          Article 8, Section 24-b, "CAPITAL GAINS TAX PROHIBITED", covers
          "realized or unrealized capital gains of an individual, family,
          estate, or trust". (Added Nov. 4, 2025.) Nine months old at the time
          of writing. It explicitly does NOT touch property tax, sales tax or
          use tax - which is exactly how Texas funds itself instead.
          Worth contrasting with Washington, which does levy a capital gains
          tax: same "no income tax" headline, opposite answer here.

       3. Unemployment insurance - EMPLOYER only, never withheld.
          Texas Labor Code Sec. 204.003, "CONTRIBUTION NOT DEDUCTED FROM
          WAGES": "An employer may not deduct any part of a contribution from
          the wages of an individual in the employer's employ."
          The taxable ceiling is in Sec. 201.082(1): the part of pay "that
          exceeds ... $9,000" per employee per calendar year.
          Note for anyone updating this: the 2026 employer rate range lives on
          twc.texas.gov, which answers HTTP 403 to automated requests AND to a
          real headless browser - it blocks at the firewall. It does not matter
          here: an employer-paid tax never appears on an employee's paycheck
          and changes no figure in this calculator.

       4. No state disability insurance, no state paid family leave payroll
          deduction. Texas has neither program.

       Consequence for the engine: like Nevada, no paidLeave and no waCares
       object. A Texas paycheck is federal income tax + Social Security +
       Medicare, and nothing else.
       ----------------------------------------------------------------------- */
    texas: {
      name: "Texas",
      abbr: "TX",
      incomeTax: { hasIncomeTax: false }
    },

    /* -----------------------------------------------------------------------
     * TENNESSEE — aucun impot sur le revenu des salaires.
     *
     * ⛔ tn.gov EST INJOIGNABLE depuis cette machine. Quatre methodes, quatre
     * echecs, le 05/09/2026 : curl avec user-agent Chrome meurt au handshake TLS
     * (schannel), Node donne ECONNRESET sur www.tn.gov et 403 sur l'apex, et un
     * VRAI Chromium recoit ERR_CONNECTION_RESET. Qu'un navigateur reel echoue
     * aussi prouve que ce n'est PAS un filtrage d'user-agent comme
     * tax.hawaii.gov — c'est coupe au niveau reseau. Ne pas retenter : voir
     * .tooling/sources/tennessee.md pour les deux hotes officiels qui, eux,
     * repondent.
     *
     * SOURCE 1, la loi elle-meme. Public Chapter 181, Actes de 2017 (HB 534),
     * telecharge le 05/09/2026 depuis publications.tnsosfiles.com — le serveur
     * de publication du Secretaire d'Etat, HTTP 200, 3 724 474 octets.
     * Section 13, modifiant Tennessee Code Annotated § 67-2-102, verbatim :
     *   « (5) For any tax year that begins on or after January 1, 2021, and for
     *     subsequent tax years, zero percent (0%). »
     * Section 15 avance la date d'abrogation de 2022 a 2021.
     * => 0 % depuis les exercices ouverts au 1er janvier 2021, donc 0 % en 2026.
     *
     * SOURCE 2, la liste officielle des taxes. tn.gov/revenue/taxes.html,
     * instantane Wayback du 28/07/2026. Aucun impot sur le revenu des personnes
     * parmi les taxes actives ; le Hall Income Tax figure sous « Archived Taxes »
     * a cote du Gift Tax et de l'Inheritance Tax.
     *
     * LE PIEGE WASHINGTON, verifie et ecarte. Washington n'a pas d'impot sur le
     * revenu et pourtant 1,387 % sortent de chaque paie (PFML + WA Cares) : dire
     * « rien ne sort » sans verifier donnerait un net faux. Page « Employers » du
     * Tennessee Department of Labor & Workforce Development, archive du
     * 29/03/2024 : l'« Unemployment Insurance Tax » est rangee sous EMPLOYERS,
     * et la section « Employees » ne liste que Safety & Health, Labor Laws,
     * Education Opportunities et Injuries at Work — aucune cotisation salariale.
     * => Rien n'est retenu au niveau de l'Etat.
     *
     * SOURCE 3, l'assiette du Hall Income Tax — celle qui porte l'angle de la
     * page. tn.gov/revenue/taxes/hall-income-tax.html, instantane Wayback du
     * 08/03/2026, relu le 05/09/2026 (HTTP 200), verbatim :
     *   « The Hall income tax is imposed only on individuals and other entities
     *     receiving interest from bonds and notes and dividends from stock. »
     * et, sur l'abrogation : « repealed for tax periods that begin on
     * January 1, 2021 ».
     *
     * ⛔ CETTE LIGNE A FAILLI PARTIR SANS SOURCE. Le 05/09/2026 la page affirmait
     * deja que le Hall tax ne frappait que les interets et dividendes, en ne
     * s'appuyant que sur PC 181 — qui AMENDE § 67-2-102 sans jamais en citer la
     * phrase d'assiette. Le fichier de sources l'avait ecrit noir sur blanc :
     * « A lire avant de l'ecrire. » Ca ne l'avait pas ete. L'affirmation etait
     * vraie, la diligence ne l'etait pas : c'est exactement le cas ou on publie
     * du juste par chance. Le controle independant l'a rattrape avant la mise en
     * ligne.
     *
     * A SAVOIR pour la page : un salarie du Tennessee n'a donc jamais paye
     * d'impot d'Etat sur son salaire, meme avant 2021. C'est l'angle qui
     * distingue cette page des trois autres Etats sans impot deja publies. */
    tennessee: {
      name: "Tennessee",
      abbr: "TN",
      incomeTax: { hasIncomeTax: false }
    },

    /* -----------------------------------------------------------------------
       GEORGIA - added 2026-08-28. The first state on this site that actually
       taxes wages, so this block is where the pattern for the other 40 gets
       set. Read verbatim on dor.georgia.gov, page "Important Tax Updates",
       section "2026 Income Tax Changes", on 2026-08-28:

         "The Georgia income tax rate has been reduced to a flat rate of 4.99%."

         "The Georgia standard deduction has been increased to $15,000 for
          single taxpayers, heads of households, and married taxpayers filing
          separately, or $30,000 for married taxpayers filing jointly"

       Note the deduction is NOT the same for every filer, which is why the
       engine had to learn to read a table here and not a single number.
       Head of household takes $15,000, the same as single - do not assume it
       sits between the two the way the federal one does.

       A flat tax is expressed as a single band running to Infinity. That is
       not a workaround: progressiveTax already handles it, and writing it this
       way means a future rate change is a one-line edit.

       Unemployment insurance - EMPLOYER only, never withheld.
       dol.georgia.gov, "Learn About Unemployment Taxes and Benefits",
       read 2026-08-28, verbatim: "In Georgia, employers pay the entire cost
       of unemployment insurance benefits." Taxable on the first $9,500 per
       employee per year. Nothing reaches the employee's stub.

       NOT YET VERIFIED, so the page must not claim it: whether any Georgia
       county or city levies its own income tax. Two attempts on dor.georgia.gov
       found no local withholding schedule, but absence of a page is not proof
       of absence of a tax. Until it is read on a source, the page says only
       what the calculator does, which is model the state tax.

       Also read on the same DOR page, and worth a section of its own:
       "Georgia did not conform to the exemptions from income for overtime and
        tipped wages in the One Big Beautiful Bill Act. However, up to $1,750
        of each may be exempted from the calculation of taxable net income."
       So the federal deduction reaches $25,000 of tips while Georgia stops at
       $1,750. That divergence is claimed on the return, not through payroll,
       so it is not modeled here - it is explained on the page.
       ----------------------------------------------------------------------- */
    /* -----------------------------------------------------------------------
       FLORIDA - added 2026-08-28. Fourth by real traffic on the competitor we
       measured, and the reason it is here rather than a state with an emptier
       search page: choosing states by how contested the results looked was a
       bad criterion, and it cost us a page on Nevada, which turns out to sit
       near the bottom of the traffic list.

       1. No personal income tax - but NOT the flat prohibition Texas has, and
          the difference is worth stating precisely rather than lumping the two
          together. Florida Constitution, Article VII, Section 5(a), read
          verbatim on flsenate.gov on 2026-08-28:

            "NATURAL PERSONS. No tax upon estates or inheritances or upon the
             income of natural persons who are residents or citizens of the
             state shall be levied by the state, or under its authority, in
             excess of the aggregate of amounts which may be allowed to be
             credited upon or deducted from any similar tax levied by the
             United States or any state."

          That is a ceiling tied to what federal law allows to be credited, not
          the outright "may not impose" of Texas Article 8 Section 24-a. The
          practical result today is the same - nothing is withheld from a
          Florida paycheck - and the page says exactly that and no more. Do not
          write anything about WHY the ceiling comes to zero without reading a
          source for it first.

          Subsection (b) caps tax on non-natural persons at 5% of net income.
          That is the corporate income tax and has nothing to do with a wage
          earner's paycheck.

       2. Reemployment tax - EMPLOYER only, never withheld.
          floridarevenue.com, "Florida Reemployment Tax", read 2026-08-28,
          verbatim: "Reemployment tax is paid by employers" and "Only the first
          $7,000 of wages paid to each employee by their employer in a calendar
          year is taxable."
          $7,000 is the federal floor for a state wage base - no state uses a
          lower one. Same page: Florida renamed its Unemployment Compensation
          Law the Reemployment Assistance Program Law in 2012, which is why the
          tax is called something different here than everywhere else.

       3. No state disability insurance, no state paid family leave deduction.

       Consequence for the engine: like Nevada and Texas, no paidLeave and no
       waCares object. A Florida paycheck is federal income tax + Social
       Security + Medicare, and nothing else.
       ----------------------------------------------------------------------- */
    florida: {
      name: "Florida",
      abbr: "FL",
      incomeTax: { hasIncomeTax: false }
    },

    /* -----------------------------------------------------------------------
       ILLINOIS - added 2026-08-28. Sixth by real traffic on smartasset, and the
       first state here whose deduction can vanish entirely, which is why the
       engine had to learn deductionPhaseOut before this block could exist.

       1. Flat rate. tax.illinois.gov, "Income Tax Rates", read 2026-08-28,
          verbatim: "Individual Income Tax  Effective July 1, 2017:
          4.95 percent of net income". Unchanged since 2017.

       2. Personal exemption, NOT a standard deduction. Illinois Department of
          Revenue bulletin FY 2026-15, "What is coming in 2026?", verbatim:
          "Personal Exemption - The personal exemption amount for tax year 2026
          will increase to $2,925."
          It is granted PER EXEMPTION - the filer, a spouse, each dependent -
          not per return. This calculator does not ask about dependents, so it
          counts the filer only, and two for a joint return. Anyone with
          dependents gets a larger exemption than we show, which makes our
          figure conservative rather than flattering. The page says so.

       3. The exemption DISAPPEARS above a threshold. Same bulletin, verbatim:
          "The Illinois exemption allowance, Illinois Property Tax Credit, and
          the K-12 Education Expense Credit are not allowed if the taxpayer's
          adjusted gross income for the taxable year exceeds $500,000 for
          returns with a federal filing status of married filing jointly, or
          $250,000 for all other returns."
          Note "not allowed", not "reduced": it is a cliff, not a taper. Without
          deductionPhaseOut the calculator would hand a high earner an exemption
          Illinois does not give them, and would do it silently.

       4. Unemployment insurance - EMPLOYER only. ides.illinois.gov, "What Every
          Worker Should Know About Unemployment Insurance", read 2026-08-28,
          verbatim: "Benefits are financed by employer payroll taxes - not by
          any deductions from your wages."

       NOT VERIFIED, so the page claims nothing about it: whether any Illinois
       municipality levies its own income tax.
       ----------------------------------------------------------------------- */
    illinois: {
      name: "Illinois",
      abbr: "IL",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 2925,
          marriedJoint: 5850,          // two exemptions, filer and spouse
          headOfHousehold: 2925
        },
        deductionPhaseOut: {
          single: 250000,
          marriedJoint: 500000,
          headOfHousehold: 250000
        },
        brackets: {
          single:          [[Infinity, 0.0495]],
          marriedJoint:    [[Infinity, 0.0495]],
          headOfHousehold: [[Infinity, 0.0495]]
        }
      }
    },

    /* GEORGIE — la SEULE entree de ce fichier qui n'avait aucune source ecrite,
       trouve le 10/09/2026 en verifiant une citation que la page attribuait au
       DOR sans pouvoir la produire. Le taux etait juste ; la preuve manquait.

       Source, lue le 2026-09-10, HTTP 200 : Georgia Department of Revenue,
       « 2026 Employer's Tax Guide (updated June 2026) », PDF de 3 434 407
       octets. Verbatim, page 1 :
         « The income tax rate has been reduced from a flat rate of 5.19% to a
           flat rate of 4.99%. Note: Employers must continue to withhold at the
           rate of 5.19% before the effective date of the change and can begin
           withholding at the new rate of 4.99%, starting May 11, 2026. »

       ⚠️ A ECRIRE SUR LA PAGE UN JOUR : une fiche de paie georgienne de 2026
       melange DEUX taux. L'employeur retient 5,19 % jusqu'au 10 mai et peut
       passer a 4,99 % a partir du 11. Notre calculateur donne l'IMPOT DU de
       l'annee, a 4,99 %, ce qui reste juste — mais quelqu'un qui compare son
       cumul de janvier a mai avec cette page trouvera un ecart, et il aura
       raison. C'est le meme genre de fait que le 4,09 % / 3,99 % de la
       Caroline du Nord.

       Deduction standard 15 000 / 30 000 $ : deja en place depuis le 28/08,
       non re-verifiee ce jour. 🔎 A recouper sur le meme guide.
       ----------------------------------------------------------------------- */
    georgia: {
      name: "Georgia",
      abbr: "GA",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 15000,
          marriedJoint: 30000,
          headOfHousehold: 15000
        },
        brackets: {
          single:          [[Infinity, 0.0499]],
          marriedJoint:    [[Infinity, 0.0499]],
          headOfHousehold: [[Infinity, 0.0499]]
        }
      }
    },

    /* Pennsylvania — flat 3.07%, and the only state here that taxes a 401(k).
       Rate, source: PA Department of Revenue, REV-413 (I), "2026 Instructions
       for Estimating PA Personal Income Tax". Read 2026-08-28. The 2026
       worksheet says, in its own words, "2026 ESTIMATED TAX — Multiply Line 1
       by 3.07 percent (0.0307)". That is the state's own 2026 form, not a
       carried-over prior-year figure.

       No deduction and no exemption: Line 1 of that same worksheet is
       "expected PA-taxable income" and is multiplied by the rate directly.
       Pennsylvania taxes compensation from the first dollar. Low earners are
       relieved by the Special Tax Forgiveness Credit, which is a credit and
       not a deduction, so it cannot be modelled as one — it is explained on
       the page instead.

       taxesRetirementDeferrals: PA does NOT let a 401(k) contribution reduce
       state tax. Source, verbatim: PA Personal Income Tax Guide, "Gross
       Compensation", DSM-12 (08-2025), p.51 — contributions to a "401(k) Plan
       or 403(b) plan or other program on behalf of the employee ... are not
       excludable from the employee's Pennsylvania income." Read 2026-08-28.
       Without this flag the calculator would understate PA tax for every
       visitor who saves for retirement, which is precisely the class of quiet
       error this site exists to avoid. */
    pennsylvania: {
      name: "Pennsylvania",
      abbr: "PA",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: 0,
        taxesRetirementDeferrals: true,
        brackets: {
          single:          [[Infinity, 0.0307]],
          marriedJoint:    [[Infinity, 0.0307]],
          headOfHousehold: [[Infinity, 0.0307]]
        }
      },

      /* Unemployment Compensation, employee share. Source: PA Department of
         Labor & Industry, "Employee Withholding". Read 2026-08-28: the table
         gives 0.07% (.0007) for "2023 and thereafter", and the page states
         that employee contributions "are based on an individual's total
         (gross) wages and are not limited to the taxable wage base in effect
         for employer contributions" — so there is no cap. */
      employeePrograms: [
        { label: "PA Unemployment (0.07%)", rate: 0.0007, wageCap: null }
      ]
    },

    /* MICHIGAN.
       Source officielle : Michigan Department of Treasury, form 446
       (Rev. 10-25), "2026 Michigan Income Tax Withholding Guide". Lue le
       2026-08-29. Sa toute premiere ligne de donnees, verbatim :
       "Withholding Rate: 4.25%  Personal Exemption Amount: $5,900", et p.2 :
       "The withholding rate is 4.25 percent of compensation after deducting
       the personal and dependency exemption allowance."

       ⚠️ COMMENT CETTE SOURCE A ETE LUE. www.michigan.gov renvoie HTTP 403 a
       toute requete automatique — WebFetch, curl avec un User-Agent de
       navigateur, et Chrome pilote y echouent tous les trois (Akamai
       "Access Denied"). legislature.mi.gov bloque de meme (Check Point WAF).
       Le PDF officiel a donc ete lu dans l'instantane du 2026-01-15 conserve
       par la Wayback Machine :
       web.archive.org/web/20260115184933/https://www.michigan.gov/taxes/-/media/Project/Websites/taxes/Forms/SUW/TY2026/446_Withholding-Guide_2026.pdf
       C'est le fichier PDF de l'Etat lui-meme, 406 043 octets, pas la
       paraphrase d'un tiers. Le detour est note ici parce qu'il devra etre
       refait a chaque mise a jour du barème.

       La deduction est une EXONERATION PAR PERSONNE, pas un forfait : 5 900 $
       multiplies par le nombre d'exonerations declarees sur le MI-W4. Meme
       mecanique que l'Illinois, et modelisee de la meme facon :
       une exoneration pour un celibataire, deux pour un couple depose
       conjointement. Aucune suppression au-dela d'un seuil de revenu :
       le guide n'en mentionne aucune, et rien n'est ajoute sans source.

       Pas de taxesRetirementDeferrals : l'impot du Michigan part du revenu
       brut ajuste federal, dont un versement 401(k) est deja exclu. La
       Pennsylvanie reste le seul Etat du site a taxer ces versements.

       Pas d'employeePrograms : le guide 446 ne prevoit aucune retenue
       salariale autre que l'impot sur le revenu. L'assurance chomage du
       Michigan est payee par l'employeur.

       ⚠️ NON MODELISE, ET DIT SUR LA PAGE : environ deux douzaines de villes
       du Michigan levent leur propre impot. Detroit prend 2,4 % aux residents
       et 1,2 % aux non-residents, apres une exoneration de 600 $ par personne.
       Source : Michigan Department of Treasury, form 5469 (Rev. 05-25),
       "2026 City of Detroit Income Tax Withholding Guide", p.2, verbatim :
       "The City of Detroit income tax rate for residents is 2.4% (multiply by
       0.024). The City of Detroit income tax rate for nonresidents is 1.2%
       (multiply by 0.012)." Lue le 2026-08-29 par le meme detour Wayback.
       Comme pour Philadelphie, le calculateur ne modelise que la couche Etat
       et l'ecrit noir sur blanc. */
    /* -----------------------------------------------------------------------
       NORTH CAROLINA - ajoute le 2026-09-09. 13e Etat publie.

       LE TAUX. Deux sources officielles 2026, independantes l'une de l'autre.
       1. NCDOR, page « Tax Rate Schedules », lue le 2026-09-09 (HTTP 200),
          verbatim :
            « For Taxable Years beginning in 2025, the North Carolina
              individual income tax rate is 4.25% (0.0425). »
            « For Taxable Years after 2025, the North Carolina individual
              income tax rate is 3.99% (0.0399). »
          Suivi de : « Additional rate changes may apply to tax years beginning
          with 2027 based on certain rate reduction triggers », cf. Session
          Law 2023-134. Donc 3,99 % vaut pour 2026 ; 2027 n'est PAS acquis et
          la page ne doit rien en dire.
       2. Formulaire NC-30, « 2026 Income Tax Withholding Tables and
          Instructions for Employers », revision Web 11-25, telecharge le
          2026-09-09 depuis ncdor.gov (application/pdf, 570 759 octets),
          encadre « New for 2026 », verbatim :
            « As a result of Session Law 2023-134, the individual income tax
              rate for tax year 2026 will be 3.99%. »

       LA DEDUCTION STANDARD. Formulaire NC-4, « Employee's Withholding
       Allowance Certificate », revision Web 10-25 — donc la version en vigueur
       pour les paies 2026 — Part II, ligne 2, verbatim :
            « $12,750 if Single / $25,500 if Married Filing Jointly or
              Surviving Spouse / $12,750 if Married Filing Separately /
              $19,125 if Head of Household »
       Recoupe sur le NC-30 2026, feuilles « Annualized Method » : 12 750,00 $
       pour « Single Person, Married Person, or Surviving Spouse » et
       19 125,00 $ pour « Head of Household ».
       ⛔ La page NCDOR « NC Standard Deduction or NC Itemized Deductions »
       donne les memes montants mais s'annonce « for tax year 2025 » : elle ne
       peut PAS servir de source 2026. Ce sont le NC-4 et le NC-30 qui datent.
       Aucun supplement pour les 65 ans et plus ni pour les non-voyants, a la
       difference du federal (meme page NCDOR).

       ⛔ LE PIEGE PROPRE A LA CAROLINE DU NORD : LE TAUX RETENU N'EST PAS LE
       TAUX D'IMPOT. NC-30 2026, sous chaque feuille de calcul, verbatim :
         « The withholding calculations are based on the individual income tax
           rate of 3.99% plus 0.1%. This results in a withholding tax rate of
           4.09%. »
       L'employeur preleve donc 4,09 % la ou l'impot du sur l'annee est de
       3,99 %. Ce moteur calcule l'IMPOT (3,99 %), pas la retenue : le net
       affiche ici est donc legerement SUPERIEUR a celui d'une fiche de paie de
       Caroline du Nord, et l'ecart revient sous forme de remboursement. Cet
       ecart est explique sur la page, il n'est pas modelise dans le net —
       modeliser la retenue donnerait un « take-home » faux sur l'annee.

       LE PIEGE WASHINGTON, verifie et ecarte. Rien d'autre que l'impot sur le
       revenu ne sort d'une paie de Caroline du Nord au titre de l'Etat.
       N.C. Division of Employment Security, « Employer Tax FAQs »,
       https://www.des.nc.gov/need-help/faqs/employer-tax-faqs
       relue le 2026-09-10 (HTTP 200), verbatim EXACT :
         « Employers pay unemployment insurance taxes based on employers'
           payroll. Unemployment taxes are not deducted from employees'
           wages. »
       ⚠️ CORRIGE le 10/09/2026, deux erreurs dans la version precedente :
         - l'URL citee (page « Am I Required to Pay Taxes? ») rend aujourd'hui
           un HTTP 404 : la page a bouge ;
         - nous ecrivions « based on employer payrolls » ENTRE GUILLEMETS alors
           que la source dit « based on employers' payroll ». Des guillemets
           promettent le mot exact ; ils ne se paraphrasent pas.
       La phrase est dans un accordeon FERME de la page : `innerText` ne la voit
       pas, il faut lire le HTML rendu.
       Pas de PFML ni d'assurance dependance a la Washington : aucune n'existe
       en Caroline du Nord au 2026-09-09 — et cette absence est une absence de
       page, pas une preuve : la page dit ce que le calcul fait, pas ce que
       l'Etat ne fait pas.

       LE 401(k). L'impot de Caroline du Nord part du revenu brut ajuste
       FEDERAL. NCDOR, « Important Notice: Impact of Recently Enacted Laws on
       North Carolina Individual and Corporate Income Tax Returns », 23/07/2026
       mis a jour le 29/07/2026, verbatim : « For individuals, North Carolina
       taxable income starts with federal adjusted gross income (AGI). » Une
       cotisation 401(k) classique sort deja de l'AGI federal, donc elle reduit
       aussi l'impot d'Etat. C'est le comportement par defaut du moteur, et il
       est ici source plutot que suppose.

       NON VERIFIE, donc la page n'en dit RIEN : l'existence ou non d'un impot
       sur le revenu leve par une ville ou un comte de Caroline du Nord.
       Aucune source lue dans un sens ou dans l'autre le 2026-09-09.

       NON MODELISE, donc explique sur la page : la « child deduction » de
       N.C. Gen. Stat. 105-153.5(a1), qui depend du nombre d'enfants et du
       revenu, et la deduction itemisee — la Caroline du Nord n'accepte que
       les interets d'emprunt immobilier, la taxe fonciere, les dons, les frais
       medicaux et, depuis la Session Law 2026-41, les pertes de jeu.
       ----------------------------------------------------------------------- */
    "north-carolina": {
      name: "North Carolina",
      abbr: "NC",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 12750,
          marriedJoint: 25500,
          headOfHousehold: 19125
        },
        brackets: {
          single:          [[Infinity, 0.0399]],
          marriedJoint:    [[Infinity, 0.0399]],
          headOfHousehold: [[Infinity, 0.0399]]
        }
      }
    },

    /* -----------------------------------------------------------------------
       NEBRASKA - ajoute le 2026-09-09. 14e Etat publie.

       LA SOURCE, une seule et elle porte tout : formulaire 1040N-ES,
       « Nebraska Individual Estimated Income Tax Payment Vouchers », millesime
       2026, telecharge le 2026-09-09 depuis revenue.nebraska.gov
       (application/pdf, 611 808 octets, HTTP 200). C'est le document que le
       contribuable utilise pour estimer son impot 2026 : il porte donc le
       bareme 2026 ET la deduction standard 2026, la ou le livret du 1040N
       n'existera qu'en 2027.

       BAREME, page 6, « 2026 Nebraska Estimated Income Tax Rate Schedule »,
       verbatim pour le celibataire :
         « 2.46% of the income » jusqu'a 4 130 $
         « $101.60 + 3.51% of the excess over $4,130 » jusqu'a 24 760 $
         « $825.71 + 4.55% of the excess over $24,760 » jusqu'a 39 900 $
         « $1,514.58 + 4.55% of the excess over $39,900 » au-dela.
       Marie declarant conjointement : 8 250 / 49 530 / 79 800.
       Chef de famille : 7 700 / 39 620 / 59 160.

       ⚠️ POURQUOI TROIS TAUX ET NON QUATRE. Le Nebraska imprime QUATRE
       tranches, mais les deux dernieres portent le meme taux. Le formulaire le
       dit lui-meme, verbatim : « The tax year 2026 individual income tax rates
       for the third and fourth brackets are at the same rate of 4.55% per
       Neb. Rev. Stat. § 77-2715.03(2)(c)(v). » Une quatrieme bande a 4,55 %
       apres une troisieme a 4,55 % ne change aucun resultat ; on ecrit trois
       bandes et on explique la quatrieme sur la page. Ne pas « corriger » ceci
       en rajoutant une bande : ce serait du bruit, pas de la fidelite.

       LA BAISSE. Meme document DOR, « Nebraska Tax Rate Chronologies,
       Table 1 », revision 2-2026, lue le 2026-09-09 : au 1er janvier 2025 les
       quatre taux etaient 2,46 / 3,51 / 5,01 / 5,20 ; au 1er janvier 2026 ils
       sont 2,46 / 3,51 / 4,55 / 4,55. Le taux le plus haut perd 0,65 point en
       un an — contre 0,26 point en Caroline du Nord sur la meme annee.

       DEDUCTION STANDARD 2026, 1040N-ES page 4, ligne 5, verbatim :
         « Single $8,850; Married, Filing Jointly $17,700; Head of Household
           $12,950; Married, Filing Separately $8,850 ».

       LE CREDIT PERSONNEL — ET C'EST UN CREDIT, PAS UNE DEDUCTION. Meme
       formulaire, page 6, verbatim : « Include $176 for each Nebraska personal
       exemption allowed on line 14 ». Il se retranche de l'IMPOT, pas du
       revenu, donc il vaut 176 $ pour tout le monde — la meme somme pour un
       salaire de 30 000 $ que pour un salaire de 300 000 $. Le traiter comme
       une deduction donnerait un resultat faux a tous les niveaux de revenu.
       C'est le meme mecanisme que l'Utah, a une difference pres : le credit de
       l'Utah s'efface avec le revenu, celui du Nebraska non. La chronologie
       DOR le dit : la degressivite du credit est « Not Applicable beginning in
       2018 ». D'ou phaseOutStart a l'infini et phaseOutRate a zero — ce n'est
       pas un contournement, c'est la loi.
       Convention identique aux autres Etats a exoneration par personne :
       une part pour un celibataire, deux pour un couple.

       LES TAUX DE RETENUE, QUI NE SONT PAS LES TAUX D'IMPOT. « 2026 Nebraska
       Circular EN », Rev. 11-2025 (PDF, 519 436 octets, meme hote, lu le
       09/09/2026), page 12, « Percentage Method Tables (For Wages Paid on or
       After January 1, 2026) », TABLE 1 colonne SINGLE : 2,26 % / 3,22 % /
       4,21 % / 4,35 % / 4,48 % / 4,60 %, appliques apres soustraction de la
       valeur de l'allocation de retenue. Six taux, la ou l'impot en a trois.
       ⛔ NE JAMAIS s'en servir pour calculer un net : ce sont des instructions
       aux employeurs, pas le bareme. Ils sont cites sur la page, avec leur
       page d'origine, uniquement pour expliquer pourquoi une fiche de paie du
       Nebraska ne tombe pas sur le meme chiffre que ce calculateur.

       ⛔ CE QUE CETTE PAGE NE DIT PAS, ET POURQUOI.
       Je n'ai PAS pu verifier qui paie l'assurance chomage au Nebraska.
       dol.nebraska.gov et nebraskalegislature.gov refusent la connexion depuis
       cette machine (ECONNREFUSED sur 164.119.176.91 et 164.119.161.105 — tout
       le reseau de l'Etat, alors que revenue.nebraska.gov repond 200). Deux
       methodes, deux echecs : on s'arrete la. La page dit donc ce que le
       calcul FAIT, et ne pretend pas dresser la liste de ce qui ne sort pas
       d'une fiche de paie du Nebraska. Meme regle que la Georgie.
       Idem pour un eventuel impot municipal : aucune source lue.
       ----------------------------------------------------------------------- */
    nebraska: {
      name: "Nebraska",
      abbr: "NE",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 8850,
          marriedJoint: 17700,
          headOfHousehold: 12950
        },
        brackets: {
          single:          [[4130, 0.0246], [24760, 0.0351], [Infinity, 0.0455]],
          marriedJoint:    [[8250, 0.0246], [49530, 0.0351], [Infinity, 0.0455]],
          headOfHousehold: [[7700, 0.0246], [39620, 0.0351], [Infinity, 0.0455]]
        },
        taxCredit: {
          base:          { single: 176, marriedJoint: 352, headOfHousehold: 176 },
          phaseOutStart: { single: Infinity, marriedJoint: Infinity, headOfHousehold: Infinity },
          phaseOutRate:  0
        }
      }
    },

    michigan: {
      name: "Michigan",
      abbr: "MI",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 5900,
          marriedJoint: 11800,         // deux exonerations, le declarant et le conjoint
          headOfHousehold: 5900
        },
        brackets: {
          single:          [[Infinity, 0.0425]],
          marriedJoint:    [[Infinity, 0.0425]],
          headOfHousehold: [[Infinity, 0.0425]]
        }
      }
    },

    /* UTAH — taux 2026 verifie sur DEUX sources officielles independantes le
       2026-09-02, parce que la premiere page consultee etait perimee.

       1. Utah Code Section 59-10-104, lu sur le.utah.gov, verbatim :
          « (a) the resident individual's state taxable income for that taxable
          year; and (b) 4.45%. » — suivi de « Amended by Chapter 250, 2026
          General Session ». C'est la loi elle-meme, dans sa version 2026.
       2. Utah State Tax Commission, Publication 14, « Withholding Tax Guide »,
          Rev. 4/26, en-tete verbatim : « The income tax withholding tables in
          this revision are effective for pay periods beginning on or after
          June 1, 2026 ». Chaque schedule dit « Multiply line 1 by .0445
          (4.45%) ».

       ⚠️ CE QUI A FAILLI PASSER : incometax.utah.gov/paying/tax-rates affichait
       encore, le 2026-09-02, « January 1, 2025 – current: 4.5% or .045 ».
       Cette page est perimee ; la loi et le guide de retenue disent 4,45 %.
       Un taux lu sur une seule page d'agence aurait ete faux.

       ⚠️ Le lien officiel du Pub 14 (files.tax.utah.gov/tax/forms/pubs/pub-14.pdf)
       repondait HTTP 404 le 2026-09-02, y compris depuis la page qui le publie.
       Le PDF a donc ete lu dans l'instantane de l'Internet Archive du
       2026-07-16 : web.archive.org/web/20260716180416/https://files.tax.utah.gov/tax/forms/pubs/pub-14.pdf
       (meme detour que pour le Michigan).

       L'UTAH NE DEDUIT RIEN — IL CREDITE. Il n'y a ni deduction standard ni
       exoneration personnelle : l'impot est 4,45 % du salaire entier, duquel on
       retranche un credit qui s'efface. Publication 14, Schedule 7 (ANNUAL),
       verbatim, colonne Single :
         « 2. Multiply line 1 by .0445 (4.45%) »
         « 3. Base allowance  485 »
         « 4. Line 1 minus $9,348 (not less than 0) »
         « 5. Multiply line 4 by .013 (1.3%) »
         « 6. Line 3 minus line 5 (not less than 0) »
         « 7. Withholding tax — line 2 minus line 6 (not less than 0) »
       Colonne Married : allocation de base 970, seuil 18 696 $ — les deux
       exactement le double du celibataire, comme a chaque periode de paie.

       ⚠️ HEAD OF HOUSEHOLD : la Publication 14 ne connait que deux colonnes,
       Single et Married. Le chef de famille est donc calcule sur la colonne
       Single, qui est ce que l'employeur retiendrait. C'est une hypothese
       assumee, ecrite sur la page — la declaration annuelle TC-40 lui accorde
       un seuil plus favorable, non publie pour 2026 a ce jour.

       Pas d'employeePrograms : le Pub 14 ne prevoit aucune retenue salariale
       autre que l'impot sur le revenu. */
    utah: {
      name: "Utah",
      abbr: "UT",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: 0,
        brackets: {
          single:          [[Infinity, 0.0445]],
          marriedJoint:    [[Infinity, 0.0445]],
          headOfHousehold: [[Infinity, 0.0445]]
        },
        taxCredit: {
          base:          { single: 485,  marriedJoint: 970,   headOfHousehold: 485 },
          phaseOutStart: { single: 9348, marriedJoint: 18696, headOfHousehold: 9348 },
          phaseOutRate:  0.013
        }
      }
    },

    /* OHIO — l'Etat le plus difficile a sourcer du fichier, et celui qui a
       oblige le moteur a apprendre deux mecanismes nouveaux.

       ⚠️ CE QUI NE MARCHE PAS, pour ne pas le refaire :
       - tax.ohio.gov/individual/resources/annual-tax-rates repond bien HTTP 200
         mais dit, verbatim, le 2026-09-02 : « The following are the Ohio
         individual income tax brackets for 2005 through 2025. » Le fisc de
         l'Ohio NE PUBLIE PAS 2026 sur cette page.
       - codes.ohio.gov : ERR_CONNECTION_TIMED_OUT au navigateur pilote,
         ECONNREFUSED a WebFetch. legislature.ohio.gov : ECONNREFUSED.

       ⚠️ CE QUI MARCHE :
       - la LOI, dans l'instantane Wayback du 2026-08-04 de codes.ohio.gov ;
       - le CDN de l'Etat, dam.assets.ohio.gov, qui repond HTTP 200 la ou
         tax.ohio.gov ne sert rien. C'est de la que viennent les tables de
         retenue 2026 et la notice IT 1040.

       LE BAREME. Source : Ohio Revised Code 5747.02(A)(3), lu le 2026-09-02
       dans web.archive.org/web/20260804141655/https://codes.ohio.gov/ohio-revised-code/section-5747.02
       Verbatim, sur le revenu hors activite professionnelle, apres exonerations :
         « If the balance thus obtained is equal to or less than twenty-six
           thousand fifty dollars, no tax shall be imposed on that balance. »
         « (c) For taxable years beginning in 2026 and thereafter, $332.00 plus
           2.75% of the amount in excess of $26,050. »

       ⚠️ CE N'EST PAS UNE PENTE, C'EST UNE MARCHE. A 26 050 $ d'imposable
       l'impot est nul ; a 26 051 $ il est de 332,03 $. Le saut est dans la loi,
       pas dans notre lecture : la meme structure vaut pour 2024 (360,69 $) et
       2025 (342,00 $), toutes deux lues sur la meme page. D'ou la cle "notch".

       L'EXONERATION. Source : Ohio Revised Code 5747.025, « Effective:
       September 30, 2025 », « Latest Legislation: House Bill 96 », lue dans
       l'instantane Wayback du 2026-06-09. Elle vaut PAR PERSONNE — le
       declarant, le conjoint, et chaque personne a charge — et son MONTANT
       depend du revenu. D'ou la cle "deductionByIncome", que le moteur ne
       savait pas faire avant l'Ohio.

       ⚠️ LE CHIFFRE 2026 N'EST PAS PUBLIE, ET ON ECRIT POURQUOI ON PREND
       CELUI-LA. La loi fixe un socle (2 350 / 2 100 / 1 850 $) puis ordonne,
       division (C), une indexation annuelle « in August of each year » sur le
       deflateur du PIB, arrondie au multiple de 50 $ superieur — avec cette
       phrase qui decide tout, verbatim : « The commissioner shall not make a
       new adjustment in any calendar year in which the amount resulting from
       the adjustment would be less than the amount resulting from the
       adjustment in the preceding calendar year. » L'exoneration ne peut donc
       PAS baisser.
       Les montants 2025 REELLEMENT appliques sont lus verbatim dans la notice
       officielle « 2025 Ohio IT 1040 », p.17, servie par dam.assets.ohio.gov :
         « $40,000 or less  $2,400 » · « $40,001 - $80,000  $2,150 » ·
         « $80,001 - $749,999  $1,900 » · « $750,000 or greater  $0 ».
       On retient ces montants pour 2026. C'est le PLANCHER que la loi garantit.
       Erreur maximale possible : un cran d'indexation, soit 50 $ d'exoneration,
       soit 1,38 $ d'impot. C'est ecrit sur la page.

       ⚠️ LE PLAFOND CHANGE EN 2026, LUI, ET IL EST DANS LA LOI : l'exoneration
       n'est accordee que si le revenu modifie est inferieur a « seven hundred
       fifty thousand dollars for taxable years beginning in 2025 or FIVE
       HUNDRED THOUSAND dollars for taxable years beginning in 2026 or
       thereafter ». D'ou deductionPhaseOut a 500 000 et non 750 000.

       Pas d'employeePrograms : aucune retenue salariale autre que l'impot sur
       le revenu dans les tables de retenue 2026.

       ⚠️ NON MODELISE, ET DIT SUR LA PAGE : l'impot de district scolaire.
       La notice IT 1040 en donne le taux district par district, verbatim :
       « The tax rate for each district is listed as a four-digit decimal.
       Districts with a "T" use the traditional tax base. Districts with an "E"
       use the "earned income" tax base. » Les taux lus vont de .0025 a .0200,
       soit 0,25 % a 2 %. Comme Detroit pour le Michigan, le calculateur ne
       modelise que la couche Etat et l'ecrit noir sur blanc.

       ⚠️ A SAVOIR AUSSI, ET C'EST L'ANGLE DE LA PAGE : la RETENUE de l'Ohio
       n'est pas l'IMPOT. Les tables 2026 (dam.assets.ohio.gov,
       « Withholding Tables (Effective August 1, 2026) ») disent, verbatim :
       « If the wages exceed $1,923, use the last row of the table plus 3.400%
       of the excess over $1,923. » 3,4 % de retenue pour un impot a 2,75 % :
       l'employeur prend plus que le du. Notre calculateur donne l'IMPOT
       REELLEMENT DU, comme pour tous les autres Etats. */
    ohio: {
      name: "Ohio",
      abbr: "OH",
      incomeTax: {
        hasIncomeTax: true,
        deductionByIncome: [
          { upTo: 40000, amounts: { single: 2400, marriedJoint: 4800, headOfHousehold: 2400 } },
          { upTo: 80000, amounts: { single: 2150, marriedJoint: 4300, headOfHousehold: 2150 } },
          { upTo: null,  amounts: { single: 1900, marriedJoint: 3800, headOfHousehold: 1900 } }
        ],
        deductionPhaseOut: {
          single: 500000, marriedJoint: 500000, headOfHousehold: 500000
        },
        brackets: {
          single:          [[26050, 0], [Infinity, 0.0275]],
          marriedJoint:    [[26050, 0], [Infinity, 0.0275]],
          headOfHousehold: [[26050, 0], [Infinity, 0.0275]]
        },
        notch: { over: 26050, add: 332 }
      }
    },

    /* HAWAII — 12 tranches, de 1,40 % a 11,00 %. Le bareme le plus etendu du site.
       SOURCE, lue verbatim le 05/09/2026 dans le TEXTE DE LOI, pas dans un resume :
       Act 46, Session Laws of Hawaii 2024, telecharge sur
       https://data.capitol.hawaii.gov/sessions/sessionlaws/Years/SLH2024/SLH2024_Act46.pdf
       (tax.hawaii.gov et files.hawaii.gov repondent 403 a un agent non navigateur ;
       curl avec un User-Agent Chrome passe en HTTP 200. Le 403 n'est pas une absence
       de source — c'est un blocage d'agent. Meme piege que tn.gov.)

       DEDUCTION STANDARD : Act 46 section (F), « For taxable years beginning after
       December 31, 2025 » — donc l'annee fiscale 2026 : 8 000 $ celibataire,
       16 000 $ joint, 12 000 $ chef de famille.
       ⚠️ Plusieurs resumes en ligne annoncent 4 400 $ : c'est le bareme 2024-2025.

       TRANCHES : Act 46 section 2, « any taxable year beginning after December 31,
       2024 » — ce bloc couvre 2025 ET 2026. La loi contient AUSSI un bloc
       « after December 31, 2026 » avec d'autres seuils : il prend effet en 2027,
       ne pas le confondre.
       HB 2306 (session 2026) releve les trois tranches hautes, mais « for taxable
       years beginning after 12/31/2026 » : sans effet sur 2026.

       CONTROLE DE COHERENCE fait a la main sur les trois baremes :
         - les montants cumules de la loi se recalculent ligne a ligne
           (9 600 x 1,4 % = 134 ; 134 + 4 800 x 3,2 % = 288 ; +4 800 x 5,5 % = 552...) ;
         - marriedJoint = EXACTEMENT 2 x single sur les 11 seuils ;
         - headOfHousehold = EXACTEMENT 1,5 x single sur les 11 seuils.

       ECART D'ARRONDI CONNU, mesure le 05/09/2026 — a ne pas corriger en silence :
       la loi ecrit ses points de depart cumules ARRONDIS AU DOLLAR INFERIEUR.
       Exemple : 9 600 x 1,4 % = 134,40 $, mais la loi ecrit « $134.00 plus 3.20% ».
       Notre moteur additionne tranche par tranche, sans arrondir en chemin. Sur un
       revenu imposable de 50 000 $ il donne 2 691,20 $ la ou la formule de la loi
       donne 2 691,00 $ : 0,20 $ d'ecart, soit 0,0004 %, TOUJOURS en defaveur du
       contribuable (nous annonçons un peu plus d'impot, donc un peu moins de net).
       Nous gardons le calcul par tranches, identique a celui des neuf autres Etats,
       plutot que d'ecrire une exception pour Hawaii. L'ecart est annonce sur la page
       et sur /methodology/. Si un visiteur compare au centime avec le formulaire N-11,
       c'est cette difference qu'il verra, et elle est voulue.

       ⛔ CE QUE NOUS NE DEDUISONS PAS, ET POURQUOI — a dire sur la page :
       Hawaii a deux prelevements salariaux possibles, tous deux FACULTATIFS pour
       l'employeur. Source : State of Hawaii, DLIR, Disability Compensation Division,
       « 2026 Maximum Weekly Wage Base and Maximum Weekly Benefit Amount »,
       10 decembre 2025, https://labor.hawaii.gov/dcd/files/2025/12/2026-Maximum-Weekly-Wage-Base.pdf
         - TDI (Temporary Disability Insurance), note 3 verbatim : « An employer MAY
           withhold TDI contributions of one-half the premium cost but not more than
           .5% of the employee's weekly wage, with the maximum not to exceed $7.50. »
           Base hebdomadaire maximale 2026 : 1 500,21 $. Plafond : 7,50 $/semaine,
           soit 390 $/an.
         - PHC (Prepaid Health Care), note 4 verbatim : « An employer MAY withhold
           one-half the PHC premium cost but not to exceed 1.5% of an employee's wages. »
       Le montant reel depend du cout de la prime ET du choix de l'employeur : il est
       INCONNAISSABLE depuis un salaire brut. Contrairement au PFML de Washington, qui
       est obligatoire et a taux fixe, on ne peut pas le modeliser sans inventer.
       On ne deduit donc rien, et la page annonce le plafond legal explicitement. */
    hawaii: {
      name: "Hawaii",
      abbr: "HI",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: { single: 8000, marriedJoint: 16000, headOfHousehold: 12000 },
        brackets: {
          single: [
            [9600, 0.014], [14400, 0.032], [19200, 0.055], [24000, 0.064],
            [36000, 0.068], [48000, 0.072], [125000, 0.076], [175000, 0.079],
            [225000, 0.0825], [275000, 0.09], [325000, 0.10], [Infinity, 0.11]
          ],
          marriedJoint: [
            [19200, 0.014], [28800, 0.032], [38400, 0.055], [48000, 0.064],
            [72000, 0.068], [96000, 0.072], [250000, 0.076], [350000, 0.079],
            [450000, 0.0825], [550000, 0.09], [650000, 0.10], [Infinity, 0.11]
          ],
          headOfHousehold: [
            [14400, 0.014], [21600, 0.032], [28800, 0.055], [36000, 0.064],
            [54000, 0.068], [72000, 0.072], [187500, 0.076], [262500, 0.079],
            [337500, 0.0825], [412500, 0.09], [487500, 0.10], [Infinity, 0.11]
          ]
        }
      },
      /* Declare pour la page, JAMAIS soustrait du net. Voir le commentaire ci-dessus. */
      optionalWithholding: {
        tdi: { maxEmployeeRate: 0.005, maxWeeklyWageBase: 1500.21, maxWeekly: 7.50 },
        prepaidHealthCare: { maxEmployeeRate: 0.015 }
      }
    },

    /* -------------------------------------------------------------------
       MONTANA - tax year 2026, lu sur DEUX sources officielles independantes
       le 2026-09-10 : la table de retenue de l'employeur et la loi elle-meme.
       Elles tombent sur les memes nombres au dollar pres ; le detail du
       recoupement est plus bas.

       1. « Montana Employer and Information Agent Guide with Montana
          Withholding Tax Tables - 2026 », Department of Revenue,
          https://revenuefiles.mt.gov/files/Forms/Montana_Employer_and_Information_Agent_Guide_with_Tax_Tables.pdf
          (application/pdf, 985 472 octets, HTTP 200, lu le 2026-09-10). La
          page qui le publie ecrit : « For use beginning January 1, 2026 ».

          Montana Withholding Tax Formula, W = A + ( B x ( G - C ) ), periode
          ANNUELLE, verbatim :
            Single / MFS / Married both working : 0 % jusqu'a 16 100 $ ;
              4,7 % de 16 100 a 63 600 ; puis A = 2 233 $ + 5,65 % au-dela.
            Married Filing Jointly : 0 % jusqu'a 32 200 $ ; 4,7 % jusqu'a
              127 200 ; puis A = 4 465 $ + 5,65 %.
            Head of Household : 0 % jusqu'a 24 150 $ ; 4,7 % jusqu'a 95 400 ;
              puis A = 3 349 $ + 5,65 %.

       2. Montana Code Annotated 15-30-2103, « Rate of tax », lu sur
          archive.legmt.gov le 2026-09-10, verbatim, version (Temporary) :
            « on the first $47,500 of Montana taxable income or any part of
              that income, 4.7% » (celibataire et marie separement)
            « on the first $95,000 ... 4.7% » (marie conjoint)
            « on the first $71,250 ... 4.7% » (chef de famille)
            « on any Montana taxable income in excess of ... 5.65% ».

       LE RECOUPEMENT, ET POURQUOI IL VERROUILLE LES CHIFFRES. La table de
       retenue et la loi ne parlent pas de la meme grandeur : la premiere part
       du SALAIRE BRUT, la seconde du REVENU IMPOSABLE. L'ecart entre les deux
       est exactement la deduction :
         63 600 - 16 100 = 47 500  -> le seuil de la loi, au dollar pres
         127 200 - 32 200 = 95 000 -> idem
         95 400 - 24 150 = 71 250  -> idem
       et le « A » imprime par la table est le produit :
         4,7 % x 47 500 = 2 232,50 -> 2 233 $ imprime
         4,7 % x 95 000 = 4 465,00 -> 4 465 $ imprime
         4,7 % x 71 250 = 3 348,75 -> 3 349 $ imprime
       Si un seul des six nombres avait ete mal recopie, l'egalite tomberait.

       LA DEDUCTION DU MONTANA EST LA DEDUCTION FEDERALE. 16 100 / 32 200 /
       24 150 sont, au dollar pres, les trois deductions standard federales
       2026 declarees en tete de ce fichier (Rev. Proc. 2025-32). Ce n'est pas
       une coincidence : MCA 15-30-2120 s'intitule « Adjustments to federal
       taxable income to determine Montana taxable income » et commence par
       « The items in subsection (2) are added to and the items in subsection
       (3) are subtracted from federal taxable income to determine Montana
       taxable income ». Le Montana part du revenu imposable FEDERAL - donc
       apres deduction federale - la ou la Caroline du Nord ou le Nebraska
       ecrivent leur propre deduction. Consequence pour le moteur : il n'y a
       pas de deduction d'Etat a inventer, on reprend la federale.

       ⚠️ NE PAS METTRE A JOUR CES TROIS MONTANTS SANS METTRE A JOUR
       federal.standardDeduction EN MEME TEMPS : ce sont les memes nombres,
       pour la meme raison.

       ⚠️ 2026 EST UNE ANNEE DE TRANSITION, ECRITE COMME TELLE DANS LA LOI. Le
       texte ci-dessus porte la mention « (Temporary) ... Terminates
       December 31, 2026 », et la meme section publie deja sa version
       « (Effective January 1, 2027) » : 4,7 % sur les premiers 65 000 $
       (celibataire), 130 000 $ (conjoint), 97 500 $ (chef de famille), puis
       5,4 %. Le guide de l'employeur le dit aussi : « In 2025, the rate was
       5.9%. This rate decreases in 2026 to 5.65% and in 2027 to 5.4%. »
       Cette ligne est a rejouer en janvier 2027, pas a deviner.

       2025, POUR LA COMPARAISON ECRITE SUR LA PAGE : revenue.mt.gov
       « 2025 Montana Tax Tables and Deductions », lu le 2026-09-10 : 4,7 %
       sur les premiers 21 100 $ (celibataire), 42 200 $ (conjoint),
       31 700 $ (chef de famille), puis 5,9 %.

       401(k) : guide de l'employeur, section « Withholding from Pensions,
       Annuities, Deferred Compensations, and IRAs », verbatim : « Employee
       contributions to qualifying annuity contracts ... are exempt from
       withholding requirements to the extent that the contributions are not
       included in the employee's adjusted gross income for federal income tax
       purposes. » Le versement 401(k) sort donc de la base d'Etat : pas de
       taxesRetirementDeferrals ici (contrairement a la Pennsylvanie).

       ASSURANCE CHOMAGE - le piege Washington, ecarte sur la source. Montana
       Employer Handbook, https://uid.dli.mt.gov/employer-handbook.pdf
       (858 745 octets, HTTP 200, lu le 2026-09-10), verbatim : « It is
       against the law to deduct UI taxes from your employees' wages. »
       Rien a soustraire du net.

       ⛔ CE QUE CETTE ENTREE NE DIT PAS : rien sur un impot municipal. Le
       guide de retenue ne decrit qu'une seule retenue d'Etat et n'en mentionne
       aucune autre, mais aucune source ne l'affirme en toutes lettres, donc
       la page ne l'affirme pas non plus.
       ------------------------------------------------------------------- */
    montana: {
      name: "Montana",
      abbr: "MT",
      incomeTax: {
        hasIncomeTax: true,
        /* Identiques a federal.standardDeduction, et pour cause : MCA
           15-30-2120 part du revenu imposable federal. Voir le commentaire. */
        standardDeduction: {
          single: 16100,
          marriedJoint: 32200,
          headOfHousehold: 24150
        },
        brackets: {
          single:          [[47500, 0.047], [Infinity, 0.0565]],
          marriedJoint:    [[95000, 0.047], [Infinity, 0.0565]],
          headOfHousehold: [[71250, 0.047], [Infinity, 0.0565]]
        }
      }
    },

    /* ------------------------------------------------------------------ *
       WISCONSIN, lu le 2026-09-11.

       BAREME ET DEDUCTION STANDARD 2026 - source primaire : Wisconsin
       Department of Revenue, "2026 Form 1-ES Instructions" (D-101A, R. 1-26),
       https://www.revenue.wi.gov/TaxForms2026/2026-Form1-ES-Inst.pdf
       (262 557 octets, HTTP 200, lu le 2026-09-11). Page finale, verbatim :
       « This document provides statements or interpretations of the
       following laws and regulations enacted as of January 16, 2026: ch. 71,
       Wis. Stats. » Le document donne, mot pour mot, les « 2026 Tax Rate
       Schedules for Full-Year Residents » et le « 2026 Standard Deduction ».

       ⚠️ docs.legis.wisconsin.gov (le texte code des articles 71.06 et
       71.05(22)) a refuse la connexion sur TROIS methodes distinctes le
       2026-09-11 (curl direct, curl avec un autre agent utilisateur, l'outil
       WebFetch - ECONNREFUSED a chaque fois). Regle des 3 tentatives
       appliquee : le Form 1-ES ci-dessus, document officiel du DOR qui cite
       explicitement le chapitre 71 des Wis. Stats. et la date de la loi
       qu'il interprete, sert de source primaire a sa place - le meme
       traitement que le Nevada le 10/09 (SANS_LIEN sur le texte legal brut,
       source d'agence retenue a la place).

       ⚠️ RECOUPEMENT : la page "DOR Tax Rates" generale,
       https://www.revenue.wi.gov/Pages/FAQS/pcs-taxrates.aspx (82 844
       octets, HTTP 200, lu le 2026-09-11), N'A PAS ENCORE ETE MISE A JOUR
       POUR 2026 : elle affiche toujours le bareme "2025 tax is" (seuils
       14 680 $ / 50 480 $ / 323 290 $, celibataire), sans colonne 2026. Ne
       pas confondre les deux pages : celle-ci est perimee au jour de la
       lecture, le Form 1-ES est la seule des deux a porter le mot "2026"
       sur ses baremes.

       TRANCHES 2026, Schedule A (celibataire, chef de famille, successions) :
       3,5 % jusqu'a 15 110 $, puis 4,4 % jusqu'a 51 950 $, puis 5,3 %
       jusqu'a 332 720 $, puis 7,65 %. Schedule B (declaration commune) :
       3,5 % jusqu'a 20 150 $, puis 4,4 % jusqu'a 69 260 $, puis 5,3 %
       jusqu'a 443 630 $, puis 7,65 %.
       RECOUPEMENT qui verrouille les tranches contre les constantes
       imprimees : 15 110 x 3,5 % = 528,85 $ (imprime 528,85) ;
       + (51 950 - 15 110) x 4,4 % = 1 620,96 $ -> 2 149,81 $ (imprime
       2 149,81) ; + (332 720 - 51 950) x 5,3 % = 14 880,81 $ -> 17 030,62 $
       (imprime 17 030,62). Meme verification en commun : 20 150 x 3,5 % =
       705,25 $ ; + (69 260 - 20 150) x 4,4 % = 2 160,84 $ -> 2 866,09 $ ;
       + (443 630 - 69 260) x 5,3 % = 19 841,61 $ -> 22 707,70 $. Les six
       constantes imprimees tombent juste : si un seuil avait ete recopie de
       travers, l'egalite casserait.

       DEDUCTION STANDARD 2026 - UNE PENTE, PAS UNE MARCHE. C'est l'angle
       propre de cette page : le Wisconsin ne publie ni un montant fixe par
       foyer, ni une table par paliers d'Etats, mais une FORMULE LINEAIRE qui
       diminue dollar pour dollar avec le revenu, jusqu'a atteindre zero.
       Verbatim, celibataire : « If Wisconsin income is: over $0 but not over
       $20,119, the 2026 Standard Deduction is: $13,960 » puis « over $20,119
       but not over $136,453, the 2026 Standard Deduction is: $13,960 less
       12% of the amount over $20,120 » puis « over $136,453: $0 ».
       Declaration commune : 25 840 $ jusqu'a 29 039 $ de revenu, puis
       « 25,840 less 19.778% of the amount over $29,040 » jusqu'a 159 690 $,
       puis 0 $. Chef de famille : 18 030 $ jusqu'a 20 119 $, puis
       « 18,030 less 22.515% of the amount over $20,120 » jusqu'a 58 827 $,
       PUIS UN DEUXIEME SEGMENT, « 13,960 less 12% of the amount over
       $20,120 » jusqu'a 136 453 $, puis 0 $ - deux pentes differentes bout a
       bout, imprimees ainsi par le DOR, pas une erreur de recopie (les deux
       formules donnent une valeur a moins d'un dollar l'une de l'autre au
       point de jonction, 58 827 $ : 9 315,12 $ contre 9 315,16 $ calcule
       ici).

       EXEMPTION PERSONNELLE 2026, en plus de la deduction ci-dessus,
       verbatim (meme document, note de bas de page du tableau) : « Your
       exemptions are $700 for yourself, $700 for your spouse if filing a
       joint return, and $700 for each dependent. Add $250 to the total if
       you are 65 years of age or over... » Notre calculateur ne demande pas
       de personnes a charge ni d'age, donc seule la part de 700 $ par
       declarant (et par conjoint en commun) est modelisee : single 700,
       marriedJoint 1 400, headOfHousehold 700.

       RETENUE A LA SOURCE (mecanique, pas les chiffres) - Wisconsin
       Department of Revenue, Publication W-166 "Withholding Tax Guide",
       revision "(1/26)", https://www.revenue.wi.gov/DOR%20Publications/pb166.pdf
       (2 128 837 octets, HTTP 200, lu le 2026-09-11). Verbatim : « Federal
       Form W-4 cannot be used for Wisconsin withholding tax purposes »
       (formulaire WT-4 propre a l'Etat). ⚠️ Ce guide porte encore la mention
       "Effective for Withholding Periods Beginning on or After January 1,
       2022" et sa rubrique "Important News" dit "Current withholding rates
       continue for 2025" (non mise a jour pour 2026) : ses propres montants
       de methode alternative (6 702 $ / 17 780 $ celibataire) ne sont donc
       PAS repris ici, seule sa mecanique (WT-4, formulaire d'exemption) est
       citee. Les montants imposables viennent du Form 1-ES 2026 ci-dessus.

       ASSURANCE CHOMAGE - employeur seul. Wisconsin DWD, "UI Employer
       Handbook" (UCB-201-P, R. 03/16/2026),
       https://dwd.wisconsin.gov/ui201/pdf/ucb201print.pdf (1 315 282
       octets, HTTP 200, lu le 2026-09-11), verbatim : « The program is
       financed solely through employer contributions (taxes). » Rien a
       soustraire du net.

       ⛔ CE QUE CETTE ENTREE NE DIT PAS : rien sur un impot municipal ou de
       comte - aucune source lue n'en mentionne, en bien ou en mal ; rien sur
       le Married Filing Separately (notre calculateur ne propose pas ce
       statut) ; rien sur l'age 65+ ou les personnes a charge (le
       calculateur ne les demande pas).
       ------------------------------------------------------------------- */
    wisconsin: {
      name: "Wisconsin",
      abbr: "WI",
      incomeTax: {
        hasIncomeTax: true,
        slidingDeduction: {
          single: [
            { upTo: 20119, amount: 13960 },
            { upTo: 136453, from: 20120, base: 13960, rate: 0.12 },
            { upTo: null, amount: 0 }
          ],
          marriedJoint: [
            { upTo: 29039, amount: 25840 },
            { upTo: 159690, from: 29040, base: 25840, rate: 0.19778 },
            { upTo: null, amount: 0 }
          ],
          headOfHousehold: [
            { upTo: 20119, amount: 18030 },
            { upTo: 58827, from: 20120, base: 18030, rate: 0.22515 },
            { upTo: 136453, from: 20120, base: 13960, rate: 0.12 },
            { upTo: null, amount: 0 }
          ]
        },
        personalExemption: {
          single: 700,
          marriedJoint: 1400,
          headOfHousehold: 700
        },
        brackets: {
          single:          [[15110, 0.035], [51950, 0.044], [332720, 0.053], [Infinity, 0.0765]],
          marriedJoint:    [[20150, 0.035], [69260, 0.044], [443630, 0.053], [Infinity, 0.0765]],
          headOfHousehold: [[15110, 0.035], [51950, 0.044], [332720, 0.053], [Infinity, 0.0765]]
        }
      }
    },

    /* ARKANSAS - ajoute le 2026-09-12. 17e Etat publie.
       ⚠️ REVISE LE 2026-11-11 : le taux plafond passe de 3,9 % a 3,7 % et la SOURCE du
       bareme passe de l'AR1000ES (formulaire d'estimation) a la FORMULE DE RETENUE de la DFA.

       LA SOURCE DU BAREME (lue le 2026-11-11) : « State of Arkansas, Department of Finance
       and Administration, Withholding Tax, Formula Method, Effective 01/01/2026 »,
       https://www.dfa.arkansas.gov/wp-content/uploads/Withholding-Tax-Formula.pdf
       (application/pdf, 496 516 octets, HTTP 200, sha256 8a2d94f0...11cbc64 ; metadonnees du
       PDF : ModDate 2026-05-29, CreationDate 2026-05-06). Les 4 pages ont ete lues en entier
       avec pypdf. C'est le document que l'employeur utilise pour retenir l'impot : c'est donc
       la source la plus directe pour une calculatrice de paie. Pourquoi 3,7 % : la version
       en ligne le 2026-11-11 imprime 3,70 % au-dessus de 26 400 $ ; l'ancienne table (AR1000ES,
       lue le 2026-09-12) imprimait 3,9 %. Le texte du PDF ne cite pas la loi ; la baisse a
       ete rapportee par la presse (Arkansas House / Senate, mai 2026), JAMAIS utilisee ici
       comme source d'un taux.

       LES REGLES, verbatim (page 2 du PDF) :
         « 2. Subtract the Standard Deduction of $ 2,470 to arrive at Net Taxable Income. If
         Net Taxable Income is below $100,001, look up the income at the $50 range (midrange of
         $100). For $100,001 and over, use the exact dollar figure. »
         « 3. Compute the Annual Gross Tax on the Net Taxable Income using the bracket below
         and round that result. »
         « 4. Multiply the total number of Withholding Exemptions claimed on Form AR4EC by
         $29.00 to arrive at the total amount of Annual Personal Tax Credits allowed. »
       Exemple imprime (page 4, mensuel 2 127 $, 2 exemptions) : 25 524 - 2 470 = 23 054 ->
       milieu 23 050 ; 23 050 x 3,4 % - 287,97 = 495,73 -> 496 ; moins 2 x 29 = 438 ; /12 =
       36,50 $. Reproduit par test-engine.js.

       LE TABLEAU IMPRIME (« Tax Bracket », de... jusqu'a... , pourcentage, moins ajustement) :
         0 - 5 599 : 0,00 % ; 5 600 - 11 199 : 2,00 % moins 111,98 ; 11 200 - 15 999 : 3,00 %
         moins 223,97 ; 16 000 - 26 399 : 3,40 % moins 287,97 ; 26 400 - 94 700 : 3,70 % moins
         367,16 ; puis 29 lignes de 100 $ de 94 701 a 97 600, TOUTES a 3,70 %, avec un ajustement
         qui part de 369,90 (94 701 - 94 800) et baisse de 10,00 $ par ligne jusqu'a 89,90
         (97 501 - 97 600) ; « 97,601 and over » : 3,70 % moins 79,90.
       Ecrit ci-dessous sous la forme { rate, adj } = « taux x revenu - ajustement », la forme
       imprimee, que le moteur applique sur le milieu de tranche (bracketLookup).
       Le « pont » de 94 701 a 97 600 existe toujours : +10 $ d'ajustement par pas de 100 $, soit
       un taux marginal d'environ 13,7 % sur cette bande, et 287,26 $ (367,16 - 79,90) d'impot
       en plus au-dela de 97 601 qu'une chaine continue a 3,7 % ne le donnerait.

       LA DEDUCTION STANDARD : 2 470 $ (meme PDF, etape 2). ⚠️ Le PDF n'imprime QU'UN montant,
       sans distinction de statut. Le calculateur double cette deduction pour une declaration
       commune (4 940 $) et le credit (58 $), comme l'AR1000ES 2026 (lue le 2026-09-12, voir
       ci-dessous : « 2026 Estimated Tax Worksheet, line 2 : standard deduction of $2,470 per
       taxpayer »). La formule de retenue d'un employeur, elle, n'applique que 2 470 $ et 29 $ par
       exemption AR4EC. Ecart a trancher : voir la note DECISION du rapport du 2026-11-11.

       Les elements ci-dessous n'ont PAS ete relus le 2026-11-11 et restent ceux du 2026-09-12 :

       « State of Arkansas, Estimated Tax Declaration Vouchers and Instructions for Tax Year 2026 »
       (AR1000ES, Instr. R 10/14/2025), dfa.arkansas.gov/wp-content/uploads/2026_Final_AR1000ES.pdf.
       Deduction : « If you do not expect to itemize deductions, enter the standard deduction of
       $2,470 per taxpayer ». ⚠️ Son TAX RATE SCHEDULE (3,9 %, bases 608 $ a 3 809 $, pont de
       3 296 a 3 713 $) est PERIME depuis la revision de la DFA : ne plus s'en servir.

       LE MEME BAREME S'APPLIQUE A TOUT LE MONDE, SANS DOUBLER LES SEUILS : la formule de la DFA
       n'a qu'UNE table, quel que soit le statut ; l'AR1000ES calcule le principal et le conjoint
       sur deux colonnes separees, chacune sur la meme table ; LegalClarity (lu le 2026-09-12) :
       « the tax brackets for these filing statuses are the same in the state of Arkansas ».
       bracketTable est donc IDENTIQUE pour single, marriedJoint et headOfHousehold.

       LE CREDIT D'IMPOT PERSONNEL : 29 $ par exemption AR4EC (formule de la DFA, etape 4). Le
       calculateur retient 29 $ (celibataire) et 58 $ (commun / chef de famille), valeurs de
       l'AR1000ES, section « TAX CREDITS » (lue le 2026-09-12). Le credit ne s'efface pas avec
       le revenu : phaseOutStart a l'infini.

       AUCUN IMPOT MUNICIPAL OU DE COMTE. Arkansas Code § 26-73-103(a)(2)(B), lu via
       codes.findlaw.com/ar/title-26-taxation/ar-code-sect-26-73-103.html le 2026-09-12,
       verbatim : « A county, municipality, or other local government shall not levy a tax on
       income. »

       L'ASSURANCE CHOMAGE NE SORT PAS DE LA PAIE. Arkansas Division of Workforce Services, FAQ,
       dws.arkansas.gov/workforce-services/unemployment/faq/, lue le 2026-09-12, verbatim :
       « No, deductions are not made from your paycheck. Arkansas employers who are covered by
       the Arkansas Division of Reemployment law are required to pay a quarterly tax on their
       payroll. »

       ⛔ CE QUE CETTE ENTREE NE DIT PAS : rien sur le Married Filing Separately ; rien sur les
       personnes a charge ni l'age 65+/aveugle/sourd (29 $ chacun selon l'AR1000ES) - le
       calculateur ne demande ni l'un ni l'autre ; rien sur les exemptions AR4EC au-dela de 1 (2).
       ------------------------------------------------------------------- */
    arkansas: {
      name: "Arkansas",
      abbr: "AR",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 2470,
          marriedJoint: 4940,
          headOfHousehold: 2470
        },
        /* Formule DFA : revenu lu au milieu de sa tranche de 100 $ sous 100 001 $, exact au-dela ;
           impot brut arrondi au dollar. Voir le commentaire ci-dessus. */
        bracketLookup: { step: 100, exactFrom: 100001, roundTax: true },
        bracketTable: (() => {
          const segments = [
            { upTo: 5599.99, amount: 0 },
            { upTo: 11199.99, rate: 0.02, adj: 111.98 },
            { upTo: 15999.99, rate: 0.03, adj: 223.97 },
            { upTo: 26399.99, rate: 0.034, adj: 287.97 },
            { upTo: 94700.99, rate: 0.037, adj: 367.16 },
            /* Le pont : 29 lignes de 100 $, 3,70 % moins un ajustement qui baisse de 10 $ par ligne. */
            { upTo: 94800.99, rate: 0.037, adj: 369.90 },  /* $94,701 - $94,800 */
            { upTo: 94900.99, rate: 0.037, adj: 359.90 },  /* $94,801 - $94,900 */
            { upTo: 95000.99, rate: 0.037, adj: 349.90 },  /* $94,901 - $95,000 */
            { upTo: 95100.99, rate: 0.037, adj: 339.90 },  /* $95,001 - $95,100 */
            { upTo: 95200.99, rate: 0.037, adj: 329.90 },  /* $95,101 - $95,200 */
            { upTo: 95300.99, rate: 0.037, adj: 319.90 },  /* $95,201 - $95,300 */
            { upTo: 95400.99, rate: 0.037, adj: 309.90 },  /* $95,301 - $95,400 */
            { upTo: 95500.99, rate: 0.037, adj: 299.90 },  /* $95,401 - $95,500 */
            { upTo: 95600.99, rate: 0.037, adj: 289.90 },  /* $95,501 - $95,600 */
            { upTo: 95700.99, rate: 0.037, adj: 279.90 },  /* $95,601 - $95,700 */
            { upTo: 95800.99, rate: 0.037, adj: 269.90 },  /* $95,701 - $95,800 */
            { upTo: 95900.99, rate: 0.037, adj: 259.90 },  /* $95,801 - $95,900 */
            { upTo: 96000.99, rate: 0.037, adj: 249.90 },  /* $95,901 - $96,000 */
            { upTo: 96100.99, rate: 0.037, adj: 239.90 },  /* $96,001 - $96,100 */
            { upTo: 96200.99, rate: 0.037, adj: 229.90 },  /* $96,101 - $96,200 */
            { upTo: 96300.99, rate: 0.037, adj: 219.90 },  /* $96,201 - $96,300 */
            { upTo: 96400.99, rate: 0.037, adj: 209.90 },  /* $96,301 - $96,400 */
            { upTo: 96500.99, rate: 0.037, adj: 199.90 },  /* $96,401 - $96,500 */
            { upTo: 96600.99, rate: 0.037, adj: 189.90 },  /* $96,501 - $96,600 */
            { upTo: 96700.99, rate: 0.037, adj: 179.90 },  /* $96,601 - $96,700 */
            { upTo: 96800.99, rate: 0.037, adj: 169.90 },  /* $96,701 - $96,800 */
            { upTo: 96900.99, rate: 0.037, adj: 159.90 },  /* $96,801 - $96,900 */
            { upTo: 97000.99, rate: 0.037, adj: 149.90 },  /* $96,901 - $97,000 */
            { upTo: 97100.99, rate: 0.037, adj: 139.90 },  /* $97,001 - $97,100 */
            { upTo: 97200.99, rate: 0.037, adj: 129.90 },  /* $97,101 - $97,200 */
            { upTo: 97300.99, rate: 0.037, adj: 119.90 },  /* $97,201 - $97,300 */
            { upTo: 97400.99, rate: 0.037, adj: 109.90 },  /* $97,301 - $97,400 */
            { upTo: 97500.99, rate: 0.037, adj: 99.90 },  /* $97,401 - $97,500 */
            { upTo: 97600.99, rate: 0.037, adj: 89.90 },  /* $97,501 - $97,600 */
            { upTo: null, rate: 0.037, adj: 79.90 }   /* 97,601 and over */
          ];
          /* Meme table pour les trois statuts (voir le commentaire ci-dessus). */
          return { single: segments, marriedJoint: segments, headOfHousehold: segments };
        })(),
        taxCredit: {
          base:          { single: 29, marriedJoint: 58, headOfHousehold: 58 },
          phaseOutStart: { single: Infinity, marriedJoint: Infinity, headOfHousehold: Infinity },
          phaseOutRate:  0
        }
      }
    },

    /* ------------------------------------------------------------------ *
       IDAHO, lu le 2026-09-12.

       ⚠️ tax.idaho.gov ET legislature.idaho.gov ont refuse la connexion
       depuis cette machine sur TROIS methodes distinctes le 2026-09-12 :
       (1) curl direct -> ERR_CONNECTION_TIMED_OUT / exit 28 (TCP vers
       164.165.66.150:443 jamais accepte, verifie avec curl -v) ; (2) curl
       force IPv4 -> meme resultat ; (3) l'outil WebFetch (ECONNREFUSED) et un
       Chromium reel headless via lire-source.js (ERR_CONNECTION_TIMED_OUT).
       sos.idaho.gov, meme TLD, a repondu HTTP 200 normalement le meme jour :
       ce n'est donc pas un blocage de idaho.gov entier, mais des serveurs
       fiscaux/legislatifs precis, injoignables depuis ce reseau. Regle des
       3 tentatives appliquee : les deux documents officiels ci-dessous ont
       ete lus dans leur instantane Internet Archive (meme detour que
       l'Utah le 02/09/2026 pour Publication 14), qui repond HTTP 200 et sert
       un PDF identique a l'original — pas un resume tiers.

       1. « Table for Percentage Computation Method of Withholding », Idaho
          State Tax Commission, EPB00744 (revision 07-23-2026), lu via
          web.archive.org/web/2026/https://tax.idaho.gov/wp-content/uploads/pubs/EPB00744/EPB00744_07-23-2026.pdf
          (application/pdf, 316 188 octets, HTTP 200 le 2026-09-12). Seule
          source retenue pour le mecanisme de paie : elle porte
          explicitement l'annee 2026. Verbatim, periode ANNUELLE :
            Single Persons Including Head of Household — « If wages after
            subtracting child tax credit allowances are: More than $1 ...
            Less than $16,100 ... $0.00 ... $16,100 [et au-dela] 5.3% of the
            amount over $16,100 ».
            Married Persons — memes mots, seuil « $32,200 ».
          Ces deux seuils sont EXACTEMENT les deductions standard federales
          2026 declarees en tete de ce fichier (IRS Rev. Proc. 2025-32) :
          l'Idaho retient sur le revenu apres deduction standard federale,
          comme le Montana.
          ⚠️ Le chef de famille N'A PAS de colonne separee dans cette table :
          il est explicitement regroupe avec le celibataire (« Single Persons
          Including Head of Household »), au seuil de 16 100 $ — different du
          traitement federal (24 150 $) et du formulaire annuel de
          declaration pour l'annee d'imposition 2025 (ou il etait regroupe
          avec le conjoint, voir point 3). C'est la table de retenue 2026 —
          celle qui gouverne ce qui sort effectivement d'un salaire — qui
          fait foi ici.

       2. Idaho State Tax Commission, communique de presse « Withholding
          tables updated for 2026 », date affichee « Friday July 31, 2026 »,
          lu via
          web.archive.org/web/2026/https://tax.idaho.gov/pressrelease/withholding-tables-updated-for-2026/
          (HTTP 200 le 2026-09-12), verbatim : « We've updated the income tax
          withholding tables for 2026. The Idaho Child Tax Credit has
          sunsetted per Idaho Code section 63-3029L. » Confirme que le
          credit d'impot pour enfant PROPRE A L'IDAHO (distinct du credit
          federal) ne s'applique plus a l'annee d'imposition 2026 — d'ou
          l'absence de toute « child tax credit allowance » non nulle dans
          notre moteur. Le montant (205 $/enfant) et le caractere
          NON-REMBOURSABLE viennent du texte de loi lui-meme, Idaho Code
          63-3029L, lu via
          web.archive.org/web/20260519032429/https://legislature.idaho.gov/statutesrules/idstat/title63/t63ch30/sect63-3029l/
          (HTTP 200 le 2026-09-12 ; direct : injoignable, meme blocage),
          verbatim : « there shall be allowed to a taxpayer a nonrefundable
          credit against the tax imposed by this chapter in the amount of
          two hundred five dollars ($205) with respect to each qualifying
          child of the taxpayer [...] For taxable years beginning on or
          after January 1, 2018, and before January 1, 2026 ».

       3. Idaho Code 63-3024, « Individuals' tax and tax on estates and
          trusts » — legislature.idaho.gov injoignable sur les memes trois
          methodes que ci-dessus le 2026-09-12 ; texte de loi lu par extrait
          indexe (WebSearch), verbatim, concordant sur plusieurs miroirs
          juridiques : « computed at the rate of five and three-tenths
          percent (5.3%) of taxable income over two thousand five hundred
          dollars ($2,500) » (celibataire), « over five thousand dollars
          ($5,000) » (declaration commune), « a return of a surviving
          spouse ... and a head of household ... shall be treated as a
          joint return ». Ces montants de 1998 sont indexes chaque annee sur
          l'IPC par la Commission (Idaho Code 63-3024A : « the state tax
          commission shall prescribe a factor ... so that inflation will
          not result in a tax increase ») — le montant EFFECTIF pour 2026
          est celui de la table de retenue ci-dessus (16 100 $ / 32 200 $),
          pas le montant brut de la loi. Pour comparaison, le formulaire
          annuel EIN00046 (revision 03-02-2026, tax year 2025, meme detour
          Wayback, HTTP 200 le 2026-09-12) donnait, verbatim, dans son
          « Worksheet » pour la ligne « Tax » : « Single or married filing
          separately, enter $4,811 » / « Married filing jointly, head of
          household, or qualifying surviving spouse, enter $9,622 » — la
          valeur 2026 (16 100 $/32 200 $) est bien plus elevee parce que 2026
          est la premiere annee ou le DOR fait correspondre directement le
          seuil de retenue a la deduction standard federale OBBBA-augmentee
          (16 100 $/32 200 $, contre 15 750 $/31 500 $ pour 2025), un
          changement de methode de calcul publie par l'agence, pas une
          erreur de recopie : les deux nombres 2026 sont, au dollar pres,
          ceux que federal.standardDeduction declare deja en tete de ce
          fichier.

       TAUX. 5,3 % depuis le 1er janvier 2025, House Bill 40 : Office of the
       Governor (Brad Little), communique « Idaho delivers largest income
       tax cut in state history, sending another $253 million back to
       Idahoans », publie le 2025-03-06 (JSON-LD datePublished
       2025-03-06T14:48:12-07:00), lu via
       web.archive.org/web/20260512222837/https://gov.idaho.gov/pressrelease/idaho-delivers-largest-income-tax-cut-in-state-history-sending-another-253-million-back-to-idahoans/
       (HTTP 200 le 2026-09-12 ; direct : ECONNREFUSED, meme IP que les
       sources tax.idaho.gov ci-dessus). Verbatim : « Governor Brad Little
       joined members of House and Senate leadership today in signing House
       Bill 40 [...] Most of the tax cut is achieved by reducing the income
       tax rate for individuals and businesses from 5.695% to 5.3%. »
       (House Speaker Mike Moyle, meme communique : « the single largest
       income tax cut in state history »). Recoupe par EIN00046 ci-dessus
       (« Effective January 1, 2025, the individual income tax rate is
       5.3% »). Inchange pour l'annee d'imposition 2026 : aucune loi de
       baisse supplementaire trouvee pour 2026 (House Bill 559, 2026, ne
       touche que la conformite federale des deductions — deduction
       seniors, pourboires, interets sur pret auto, heures supplementaires
       — pas le taux d'imposition).

       PAS DE DEDUCTION STANDARD DISTINCTE A CONSTRUIRE : le seuil de
       16 100 $/32 200 $ EST directement la deduction a soustraire (comme le
       Montana), donc standardDeduction porte ces deux nombres et brackets
       n'a qu'une seule tranche, a taux plein, au-dela.

       ASSURANCE CHOMAGE — Idaho Department of Labor, « Handbook for
       Businesses, Unemployment Insurance Tax Information » (date de
       couverture 11/5/2025), lu via
       web.archive.org/web/2026/https://www.labor.idaho.gov/wp-content/uploads/2025/11/Handbook_Tax-information_Nov.-2025-1.pdf
       (HTTP 200 le 2026-09-12), page 2, verbatim : « State Unemployment Tax
       (SUTA) is an employer-paid tax paid into the unemployment insurance
       trust fund ». Rien a soustraire du salaire de l'employe.

       ⛔ CE QUE CETTE ENTREE NE DIT PAS : rien sur un impot municipal ou de
       comte. Aucune des sources lues ne l'affirme en toutes lettres, donc la
       page ne l'affirme pas non plus (meme regle que le Montana et le
       Wisconsin). Rien non plus sur le statut Married Filing Separately (non
       propose par notre calculateur) ni sur les personnes a charge/l'age
       65+ (le calculateur ne les demande pas).
       ------------------------------------------------------------------- */
    idaho: {
      name: "Idaho",
      abbr: "ID",
      incomeTax: {
        hasIncomeTax: true,
        /* Identiques a federal.standardDeduction pour single/marriedJoint,
           et pour cause : voir le commentaire. headOfHousehold reprend le
           montant "single" parce que EPB00744 regroupe explicitement les
           deux dans sa colonne "Single Persons Including Head of
           Household" — ce n'est pas un oubli, c'est la table 2026. */
        standardDeduction: {
          single: 16100,
          marriedJoint: 32200,
          headOfHousehold: 16100
        },
        brackets: {
          single:          [[Infinity, 0.053]],
          marriedJoint:    [[Infinity, 0.053]],
          headOfHousehold: [[Infinity, 0.053]]
        }
      }
    },

    /* -----------------------------------------------------------------------
       VIRGINIA - ajoute le 2026-09-16. 19e Etat publie.

       LA SOURCE : "Income Tax Withholding Guide for Employers", Virginia
       Department of Taxation, revision 05/25 (document 2614086), telechargee
       le 2026-09-16 depuis tax.virginia.gov/sites/default/files/vatax-pdf/
       employer-withholding-instructions.pdf (application/pdf, 1 678 640
       octets, HTTP 200 direct - aucun obstacle reseau cette fois).

       LE BAREME NE S'ELARGIT PAS PAR STATUT, comme l'Arkansas. Page 21,
       "Formula for Computing Tax to be Withheld", verbatim :
         "Not over $3,000 : 2% of T"
         "$3,000 to $5,000 : $60 + (3% of excess over $3,000)"
         "$5,000 to $17,000 : $120 + (5% of excess over $5,000)"
         "Over $17,000 : $720 + (5.75% of excess over $17,000)"
       Une seule table, single ou married, contrairement a la Caroline du
       Nord ou au Nebraska qui doublent leurs seuils au mariage. Recoupement
       a la main sur l'exemple imprime page 22 (John, 5 exemptions, 63 576 $
       de brut annualise, 13 400 $ de deduction+exemptions) : T = 50 176 $,
       W = 720 + 5,75% x 33 176 = 2 628,12 $ -> imprime 2 628 $ (arrondi
       demonstratif de l'agence). Notre moteur ne recoupe pas cet exemple
       telle-quelle (il utilise 1 exemption, pas 5), mais chaque segment de
       la formule est verifie separement.

       LA DEDUCTION STANDARD 2026. Page 5, "New: Increase in Standard
       Deduction", verbatim : "the standard deduction from $8,500 to $8,750
       for single filers and from $17,000 to $17,500 for married filers
       filing jointly. Under this Act, the increase in the standard
       deduction is scheduled to sunset after Taxable Year 2026" - donc
       8 750 $ / 17 500 $ s'appliquent a l'annee d'imposition 2026, le
       millesime de cette page, avant de retomber a 3 000 $ / 6 000 $ en
       2027. headOfHousehold reprend le montant "single" : le formulaire de
       retenue VA-4 ne distingue que Single et Married (aucune case Head of
       Household), et une recherche independante (visaverge.com,
       citant le texte du House Bill 12 qui rend l'augmentation permanente)
       confirme que le chef de famille partage le seuil du celibataire,
       8 750 $, pour 2026 - source tierce utilisee en RECOUPEMENT seulement,
       jamais comme source du chiffre lui-meme.

       L'EXEMPTION PERSONNELLE, ET C'EST UNE VRAIE DEDUCTION (contrairement
       au credit du Nebraska ou de l'Utah). Page 21, legende de la formule :
       "E1 = Personal and Dependent Exemptions", et l'etape 1 de la formule
       soustrait "(E1 X $930)" du revenu annualise avant application du
       bareme. Notre calculateur ne demande pas le nombre de personnes a
       charge, donc suit la meme convention que le Wisconsin et le Nebraska :
       1 exemption (930 $) pour un celibataire ou un chef de famille, 2
       (1 860 $) pour un couple qui declare conjointement - le declarant et
       le conjoint, sans personne a charge.

       PAS D'IMPOT LOCAL SUR LE REVENU. Ce guide de 32 pages couvre chaque
       categorie de retenue qu'un employeur de Virginie doit appliquer -
       aucune occurrence du mot "local" dans tout le document, aucune ligne
       de retenue municipale ou de comte dans la formule ou les tables.
       Cette absence dans un document officiel exhaustif est le signal
       retenu ; recoupee par trois sources tierces independantes lues le
       2026-09-16 (ADP, SmartAsset, SurePayroll), qui affirment toutes en
       toutes lettres que la Virginie n'a pas d'impot local sur le revenu -
       utilisees en RECOUPEMENT seulement, jamais comme source du fait
       lui-meme. Les taxes foncieres locales existent (dls.maryland.gov et
       equivalents Virginie), mais ne sortent pas d'un salaire.

       CE QUE CETTE PAGE NE DIT PAS, ET POURQUOI. L'assurance chomage
       (VEC) : vec.virginia.gov a renvoye HTTP 403 (blocage de robot,
       verifie le 2026-09-16) sur la page qui declare l'obligation
       employeur-seul ; la meme regle est vraie sans exception dans les 18
       autres Etats deja publies sur ce site et confirmee par un organisme
       tiers de paie (rippling.com, "This tax is levied on employers, not
       their employees"), utilise en RECOUPEMENT. Rien sur Married Filing
       Separately (non propose par le calculateur) ni sur l'age 65+/aveugle
       (E2, 800 $ par exemption, que le calculateur ne demande pas).
       ----------------------------------------------------------------------- */
    virginia: {
      name: "Virginia",
      abbr: "VA",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 8750,
          marriedJoint: 17500,
          headOfHousehold: 8750
        },
        personalExemption: {
          single: 930,
          marriedJoint: 1860,
          headOfHousehold: 930
        },
        brackets: {
          single:          [[3000, 0.02], [5000, 0.03], [17000, 0.05], [Infinity, 0.0575]],
          marriedJoint:    [[3000, 0.02], [5000, 0.03], [17000, 0.05], [Infinity, 0.0575]],
          headOfHousehold: [[3000, 0.02], [5000, 0.03], [17000, 0.05], [Infinity, 0.0575]]
        }
      }
    },

    /* -----------------------------------------------------------------------
       ALASKA — 20e Etat, ajoute 2026-09-17. Deux sources officielles lues le
       jour meme, les DEUX joignables directement par curl (aucun blocage,
       contrairement a la Tennessee/Nevada/Idaho/Virginie) :

       1. AUCUN IMPOT SUR LE REVENU DES PARTICULIERS.
          tax.alaska.gov, Department of Revenue - Tax Division, page "Personal
          Income" (https://tax.alaska.gov/programs/programs/index.aspx?10001),
          lue le 2026-09-17, HTTP 200, verbatim :
            "Does Alaska have a personal income tax? The State of Alaska
             currently does not have an individual income tax, therefore no
             employee withholding for state income tax is required."
          Recoupement historique (non retenu comme source du chiffre, juste
          pour l'angle editorial) : l'impot sur le revenu des particuliers a
          ete abroge retroactivement au 1er janvier 1980 (loi signee par le
          gouverneur Jay Hammond en septembre 1980), finance par les recettes
          petrolieres du pipeline Trans-Alaska. AS 43.20.011 ("Tax on
          corporations"), la disposition actuelle du Alaska Net Income Tax
          Act, ne taxe QUE les societes aujourd'hui - confirme le 2026-09-17
          sur codes.findlaw.com/ak/title-43-revenue-and-taxation/ak-st-sect-
          43-20-011/, HTTP 200 : la section ne mentionne aucune assiette
          individuelle. Un projet de loi (SB 92, session 2025) proposerait de
          reintroduire un impot individuel a 3,2 %/5,7 % - PROPOSE, non
          adopte ; non modelise ici, et la page ne le presente pas comme une
          loi en vigueur.

       2. ASSURANCE CHOMAGE - PARTAGEE ENTRE EMPLOYEUR ET SALARIE. C'est le
          fait distinctif de cet Etat : l'Alaska est le SEUL Etat des 20 deja
          publies sur ce site ou une part de l'assurance chomage sort de la
          paie du salarie plutot que d'etre payee entierement par
          l'employeur. Source : Alaska Department of Labor and Workforce
          Development, "2026 Unemployment Insurance Tax Rates"
          (https://labor.alaska.gov/estax/2026-experience-rates.html), lue le
          2026-09-17, HTTP 200, verbatim :
            "The 2026 Employee Rate is 0.50%"
            "The 2026 Taxable Wage Base is $54,200.00"
          La page precise aussi "The Total Rate = Employer Rate + Employee
          Rate" : le salarie ne paie que sa part (0,50 %), jamais le total.
          0,50 % x 54 200 $ = 271 $ par an au maximum, atteint des 54 200 $ de
          salaire brut.

       CE QUE CETTE PAGE NE DIT PAS, ET POURQUOI. Taxe locale sur le revenu :
          aucune source d'Etat officielle listant les 165 municipalites
          (boroughs et villes) de l'Alaska n'a pu etre chargee depuis cette
          machine (commerce.alaska.gov/web/dcra/officeofthestateassessor/
          alaskataxfacts.aspx repond HTTP 403 a toute requete automatisee).
          Aucune municipalite d'Alaska taxant les salaires n'a ete trouvee
          dans les recherches menees, mais faute d'une source d'Etat lue
          directement, la page ne l'affirme pas comme un fait etabli - elle
          dit ce qu'elle sait (aucun impot local trouve) sans promettre une
          verification exhaustive des 165 juridictions. Meme prudence que
          pour la Georgie le 28/08/2026.
       ----------------------------------------------------------------------- */
    alaska: {
      name: "Alaska",
      abbr: "AK",
      incomeTax: { hasIncomeTax: false },

      /* Assurance chomage, part SALARIALE. L'Alaska est le seul des 20 Etats
         publies ou ce champ est non vide : voir la source 2 ci-dessus. */
      employeePrograms: [
        { label: "AK Unemployment Insurance (0.50%)", rate: 0.005, wageCap: 54200 }
      ]
    },

    /* -----------------------------------------------------------------------
       NORTH DAKOTA — 21e Etat, ajoute 2026-09-17. Deux sources officielles
       lues le jour meme.

       1. BAREME DE RETENUE 2026 (Section 2, formulaire W-4 2020 et apres).
          "North Dakota Income Tax Withholding Rates & Instructions, For
          wages paid in 2026", North Dakota Office of State Tax Commissioner,
          telechargee le 2026-09-17 depuis tax.nd.gov/sites/www/files/
          documents/forms/individual/2026-iit/2026-income-tax-withholding-
          rates-booklet.pdf (HTTP 200 direct, aucun obstacle reseau), page 45,
          "Annual Percentage Method Tables (Forms W-4 for 2020 and after)",
          verbatim :
            Single : "0 + 1.95% of amount over $ 57,625" puis
                     "3,916.09 + 2.50% of amount over 258,450"
            Married Filing Jointly : "0 + 1.95% of amount over $ 57,500" puis
                     "2,164.99 + 2.50% of amount over 168,525"
            Head of Household : "0 + 1.95% of amount over $ 78,475" puis
                     "4,118.40 + 2.50% of amount over 289,675"
          Chaque montant de base recoupe l'arithmetique de son propre segment
          au centime pres (verifie a la main le 2026-09-17) :
            Single    : (258450-57625) x 1,95% = 3 916,09 $ -> imprime 3 916,09 $
            Married   : (168525-57500) x 1,95% = 2 165,00 $ -> imprime 2 164,99 $ (arrondi agence)
            Head of H.: (289675-78475) x 1,95% = 4 118,40 $ -> imprime 4 118,40 $
          Cette coherence interne parfaite confirme que les trois seuils ont
          ete lus dans le bon ordre malgre une mise en page a colonnes (verifie
          trois fois avec des extractions PDF differentes : pdftotext -layout,
          -raw et sans option, resultat identique a chaque fois).

          LE FAIT DISTINCTIF DE CETTE PAGE : le seuil du couple qui declare
          conjointement (57 500 $) N'EST PAS LE DOUBLE du seuil du celibataire
          (57 625 $) — il est meme legerement PLUS BAS. C'est l'inverse du
          schema habituel (Nebraska, Caroline du Nord, bareme federal), ou le
          mariage double le seuil. La formule de retenue du Dakota du Nord
          n'essaie pas de deviner le revenu du foyer entier a partir d'un seul
          bulletin de paie : chaque tranche de retenue est calibree pour un
          SEUL salaire, quel que soit le statut, ce qui explique pourquoi les
          trois seuils (57 625 $ / 57 500 $ / 78 475 $) sont du meme ordre de
          grandeur plutot que le statut marie doublant le statut celibataire.
          Cette formule de RETENUE (ce qui sort reellement d'un bulletin de
          paie, l'objet de ce calculateur) differe du bareme STATUTAIRE de
          declaration annuelle publie separement sur tax.nd.gov/individual-
          income-tax (qui, pour 2025, dernier millesime affiche sur cette
          page au 2026-09-17, montre un seuil "Married filing jointly" a
          80 975 $ contre 48 475 $ pour "Single" — bien plus large, comme
          attendu pour une declaration annuelle). Cette page modelise la
          RETENUE, conformement a l'objet d'un "paycheck calculator".

          Pas de deduction standard ni d'exemption personnelle distinctes a
          soustraire : la tranche a 0% agit deja comme un seuil integre dans
          le bareme de retenue lui-meme (contrairement a la Virginie, qui
          soustrait deduction + exemption avant d'appliquer un bareme qui
          commence a 0 $).

       2. ASSURANCE CHOMAGE — ENTIEREMENT A LA CHARGE DE L'EMPLOYEUR, comme
          19 des 20 Etats deja publies (seul l'Alaska partage la charge).
          Source : Job Service North Dakota, "2026 Unemployment Insurance Tax
          Rate Schedules" (jobsnd.com/sites/www/files/documents/jsnd-
          documents/uitaxrateschedules2026.pdf), lue le 2026-09-17, HTTP 200,
          verbatim : "2026 Taxable Wage Base is $46,600" et "New Employer
          Rate ... Non-Construction 1.00%". Aucune mention d'un taux ou d'une
          part salariale nulle part dans ce document ni dans le "Employer's
          Handbook on the Unemployment Insurance Program in North Dakota"
          (library.nd.gov/statedocs/JobService/jsnd4036.pdf, lu le meme
          jour) — recoupe le schema standard : cette taxe ne sort jamais
          d'un bulletin de paie au Dakota du Nord, donc n'est pas modelisee
          dans employeePrograms.

       PAS D'IMPOT LOCAL SUR LE REVENU. La propre page officielle "Local
       Taxes - City and County Taxes" du Tax Commissioner
       (tax.nd.gov/business/sales-and-use-tax/local-taxes-city-and-county-
       taxes), lue le 2026-09-17, HTTP 200, enumere EXHAUSTIVEMENT les
       categories de taxes locales que villes et comtes peuvent lever,
       verbatim : "Cities and counties may levy sales and use taxes, as well
       as special taxes such as lodging taxes, lodging and restaurant taxes,
       and motor vehicle rental taxes." Aucun impot sur le revenu n'apparait
       dans cette liste exhaustive d'un document officiel dedie precisement
       a l'enumeration des taxes locales — un signal plus fort que l'absence
       de source rencontree en Alaska/Georgie, puisque la page dont c'est
       precisement l'objet ne mentionne pas d'impot local sur le revenu parmi
       les categories qu'elle liste. Recoupe par une recherche independante
       (search web, plusieurs sources tierces) confirmant qu'aucune ville du
       Dakota du Nord (Fargo, Bismarck compris) ne leve d'impot local sur le
       revenu — utilisee en RECOUPEMENT seulement.
       ----------------------------------------------------------------------- */
    "north-dakota": {
      name: "North Dakota",
      abbr: "ND",
      incomeTax: {
        hasIncomeTax: true,
        brackets: {
          single:          [[57625, 0], [258450, 0.0195], [Infinity, 0.025]],
          marriedJoint:    [[57500, 0], [168525, 0.0195], [Infinity, 0.025]],
          headOfHousehold: [[78475, 0], [289675, 0.0195], [Infinity, 0.025]]
        }
      }
    },

    /* -----------------------------------------------------------------------
       WYOMING — added 2026-09-17, the 22nd state, the 7th with no income tax
       (after Texas, Florida, Nevada, Tennessee, Washington, Alaska). CSV
       SEMrush du 01/09 : "wyoming paycheck calculator" KD 9, volume 880/mois,
       CPC 2,29 $ (retenu apres North Dakota KD 7 ; Maine, KD 9 egalement mais
       CPC 5,72 $, ecarte cette session parce que son mecanisme de retenue
       comporte un abattement standard DEGRESSIF au-dela d'un seuil de revenu
       annualise — formule non encore supportee par le moteur, chantier a
       part ; Vermont KD 9 ecarte, CPC 0,00 $, signal faible). SERP reelle
       verifiee par WebSearch le 2026-09-17 : 9/9 acteurs etablis (ADP,
       OnPay, Gusto, Indeed Flex, PaycheckCity, SmartAsset, QuickBooks,
       SurePayroll, usapaycheck.org) — porte fermee au sens strict du
       21/08, publiee quand meme sur le meme raisonnement volume/CPC que
       Virginia/Alaska/North Dakota (decision PDG du 11/09).

       ── L'ANGLE DE CETTE PAGE ────────────────────────────────────────────
       Le Wyoming ne se contente pas de taxer a 0% : la loi lui interdit
       EXPLICITEMENT, a lui-meme et a toute subdivision, de lever un impot
       sur les salaires. C'est plus fort que "le taux est a zero" (Tennessee,
       apres abrogation) ou que "la loi ne prevoit rien" (Texas, Floride) :
       c'est une clause de PREEMPTION qui couvre l'Etat ET les villes/comtes
       dans la meme phrase — source ci-dessous.

       1. AUCUN IMPOT SUR LE REVENU, NI D'ETAT NI LOCAL — LA MEME PHRASE DE
          LOI COUVRE LES DEUX. Wyoming Statutes, Title 39 ("Taxation and
          Revenue"), Chapter 12 ("Income Tax"), § 39-12-101 ("Preemption by
          state"), PDF officiel telecharge directement depuis wyoleg.gov
          (wyoleg.gov/statutes/compress/title39.pdf, HTTP 200, lu le
          2026-09-17), verbatim, texte integral du seul article du chapitre
          12 :
            "The state of Wyoming does hereby preempt for itself the field
             of imposing and levying income taxes, earning taxes, or any
             other form of tax based on wages or other income and no
             county, city, town or other political subdivision shall have
             the right to impose, levy or collect such taxes."
          C'est le SEUL article du chapitre consacre a l'impot sur le revenu
          dans l'integralite du Titre 39 (la taxation et les revenus de
          l'Etat) — aucun bareme, aucune tranche, aucun formulaire de
          retenue nulle part ailleurs dans ce titre. Recoupe par la page
          "Our Mission" du Department of Revenue (revenue.wyo.gov/our-
          mission, lue le 2026-09-17), qui enumere les taxes que le
          Department administre — mineral et excise taxes, sales/use/
          lodging/cigarette/estate tax (Excise Tax Division), mineral
          severance taxes (Mineral Tax Division), property taxes (Property
          Tax Division) — sans jamais mentionner d'impot sur le revenu des
          personnes physiques.

       2. ASSURANCE CHOMAGE — ENTIEREMENT A LA CHARGE DE L'EMPLOYEUR, comme
          20 des 21 Etats deja publies (seul l'Alaska partage la charge) —
          mais avec un mecanisme de taux NOUVEAU-VENU plus complexe que
          d'habitude, propre a l'angle de cette page. Wyoming Department of
          Workforce Services (DWS), deux pages officielles lues le
          2026-09-17, HTTP 200 :
            a) "Unemployment Taxable Wage Base" (dws.wyo.gov/dws-division/
               unemployment-insurance/wyui/unemployment-taxable-wage-base/),
               tableau HTML verbatim : "2026  $33,800" (en hausse depuis
               32 400 $ en 2025 ; 34 900 $ deja publies pour 2027).
            b) "Unemployment Tax Rates" (dws.wyo.gov/dws-division/
               unemployment-insurance/employers/unemployment-tax-rates/),
               verbatim : "The Unemployment Tax Rates in Wyoming are
               assigned per W.S. 27-3 Article 5. [...] New employers (with
               less than three years of 'experience') will be assigned a
               base rate calculated on their specific industry. [...] If an
               employer fails to complete their registration prior to
               submitting their report, they will be assigned the highest
               base rate possible which is 8.5%."
          A LA DIFFERENCE de tous les autres Etats publies a ce jour, il
          n'existe PAS un taux unique "nouvel employeur" : le taux depend du
          secteur d'activite (NAICS), avec un plafond de 8,5% pour tout
          employeur non enregistre a temps. La page ne peut donc annoncer
          qu'une fourchette sourcee, jamais un chiffre unique invente.
          Aucune mention d'une part salariale nulle part dans ces deux
          pages ni dans les FAQ employeurs du DWS : la charge ne sort donc
          jamais d'un bulletin de paie (pas d'entree employeePrograms).
       ----------------------------------------------------------------------- */
    wyoming: {
      name: "Wyoming",
      abbr: "WY",
      incomeTax: { hasIncomeTax: false }
    },

    /* -----------------------------------------------------------------------
       MISSISSIPPI — added 2026-09-17, the 23rd state. CSV SEMrush du 01/09 :
       "mississippi paycheck calculator" KD 11, volume 1 300/mois, CPC 4,67 $
       (le CPC le plus haut des quatre candidats a KD 11 : New Mexico 3,33 $,
       Rhode Island 3,69 $, South Dakota 1,79 $). South Carolina (KD 10,
       volume 1 900, CPC 2,40 $), pourtant le KD le plus bas de la liste,
       ECARTEE apres lecture de dor.sc.gov/iit le 2026-09-17 : la Caroline du
       Sud a introduit pour 2026 une "South Carolina Income Adjusted
       Deduction" (SCIAD) qui, verbatim, "may be reduced based on a
       taxpayer's federal AGI" — un abattement DEGRESSIF selon le revenu, la
       meme famille de mecanisme non supporte qui a deja ecarte le Maine le
       17/09 (chantier a part, budget dedie). SERP reelle verifiee par
       WebSearch le 2026-09-17 sur "mississippi paycheck calculator" : 9/9
       acteurs etablis (ADP, Indeed Flex, Gusto, PaycheckCity, SurePayroll,
       SmartAsset, QuickBooks, Fingercheck, OnPay) — porte fermee au sens
       strict du 21/08, publiee quand meme sur le meme raisonnement
       volume/CPC que Virginia/Alaska/North Dakota/Wyoming (decision PDG du
       11/09).

       ── L'ANGLE DE CETTE PAGE ────────────────────────────────────────────
       Le Mississippi ne taxe RIEN sur les 10 000 premiers dollars de revenu
       imposable, puis un TAUX UNIQUE de 4,0% sur le reste — pas un bareme a
       plusieurs tranches comme la Virginie ou le Dakota du Nord. C'est un
       bareme a deux segments, le second a taux constant, modelise ici comme
       [[10000, 0], [Infinity, 0.04]] dans le meme moteur `brackets` que les
       Etats progressifs.

       1. LE BAREME 2026 ET LA DEDUCTION/EXEMPTION PAR STATUT. "Withholding
          Income Tax Tables And Employer Instructions", Pub 89-700-25-1
          (Rev. 07/25), Mississippi Department of Revenue, PDF officiel
          telecharge directement depuis dor.ms.gov (dor.ms.gov/sites/
          default/files/tax-forms/business/89700251revised1.13.2026.pdf,
          HTTP 200, lu le 2026-09-17). Page 1, tableau "Income Tax Rates,
          Taxable Income (Tax Year 2026)", verbatim :
            "First $10,000 ... 0%"
            "Remaining balance (excess of $10,000) ... 4.0%"
          (des sources tierces independantes — Rippling, Netchex — citent
          4,4% pour 2026 ; la table officielle du 89-700, datee de la meme
          annee fiscale, dit 4,0% sans ambiguite et c'est ce chiffre qui est
          retenu, conformement a la regle du projet de ne jamais preferer un
          site tiers a la source officielle). Meme page, tableau "Exemptions
          and Deductions Schedule", verbatim :
            Single :      exemption $6,000,  standard deduction $2,300
            Head-of-Family ($8,000 + $1,500 per dependent) : exemption
              $9,500 (avec 1 personne a charge), standard deduction $3,400
            Married :     exemption $12,000, standard deduction $4,600
          Notre calculateur ne demande pas le nombre de personnes a charge,
          donc suit la meme convention que le Wisconsin, le Nebraska et la
          Virginie : le montant "Head-of-Family" imprime dans le tableau
          officiel du Mississippi lui-meme suppose deja UNE personne a
          charge ($8,000 de base + $1,500), retenu tel quel plutot que
          recalcule a zero personne a charge.

       2. ASSURANCE CHOMAGE — ENTIEREMENT A LA CHARGE DE L'EMPLOYEUR, comme
          21 des 22 Etats deja publies (seul l'Alaska partage la charge).
          Mississippi Department of Employment Security (MDES), deux
          documents officiels lus le 2026-09-17, HTTP 200 :
            a) "Instructions for Completing Form UI-2/3" (mdes.ms.gov/
               media/10376/UI_2_3_R_and_Instructions.pdf), verbatim en tete
               de document : "Taxable wage base per year per employee is
               $14,000."
            b) Page "Unemployment Tax Rates" (mdes.ms.gov/employers/
               unemployment-tax/reporting-and-filing/unemployment-tax-
               rates/), verbatim : "In Mississippi, the tax rate for a
               start-up business is 1.00% the first year of liability,
               1.10% the second year of liability and 1.20% the third and
               subsequent years of liability." Aucune mention d'une part
               salariale nulle part dans ces deux pages ni dans le guide de
               retenue 89-700 (pas d'entree employeePrograms).

       3. AUCUN IMPOT LOCAL SUR LE REVENU. Le guide de retenue 89-700, 25
          pages consacrees exclusivement a ce qu'un employeur mississippien
          doit retenir, ne contient AUCUNE occurrence des mots "local",
          "municipal" ou "county tax" en rapport avec un impot sur le
          revenu — seule occurrence du mot "local" dans tout le document
          concerne le lieu de travail d'un employe de maison, sans rapport
          avec la fiscalite. Meme discipline que l'Alaska/la Georgie/le
          Dakota du Nord : silence dans le document dont c'est precisement
          l'objet, retenu comme signal, recoupe par des sources tierces
          independantes (Deel, Rippling) qui confirment explicitement
          qu'aucune ville ni aucun comte du Mississippi ne leve d'impot sur
          le revenu — utilisees en RECOUPEMENT seulement, jamais comme
          source du fait lui-meme.
       ----------------------------------------------------------------------- */
    mississippi: {
      name: "Mississippi",
      abbr: "MS",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 2300,
          marriedJoint: 4600,
          headOfHousehold: 3400
        },
        personalExemption: {
          single: 6000,
          marriedJoint: 12000,
          headOfHousehold: 9500
        },
        brackets: {
          single:          [[10000, 0], [Infinity, 0.04]],
          marriedJoint:    [[10000, 0], [Infinity, 0.04]],
          headOfHousehold: [[10000, 0], [Infinity, 0.04]]
        }
      }
    },

    /* -----------------------------------------------------------------------
       NEW HAMPSHIRE — added 2026-09-29, the 24th state. CSV SEMrush du 01/09 :
       "new hampshire paycheck calculator" KD 10, volume 880/mois, CPC 3,66 $.
       Meilleur candidat par KD croissant sur le CSV apres Mississippi (KD 11)
       parmi les Etats non deja publies et non reportes : Vermont (KD 9, mais
       CPC 0,00 $ — signal publicitaire nul, deja ecarte le 17/09 pour cette
       raison sur Wyoming), Maine (KD 9, abattement degressif selon l'AGI —
       chantier moteur a part, meme famille que Maine/South Carolina deja
       reportes), South Carolina (KD 10, meme mecanisme AGI, deja ecarte le
       17/09). New Hampshire ne souleve aucun de ces problemes : pas d'impot
       sur les salaires, aucun mecanisme degressif. SERP reelle verifiee par
       WebSearch le 2026-09-29 sur "new hampshire paycheck calculator" :
       10/10 acteurs etablis (Indeed Flex, ADP, Gusto, SmartAsset, QuickBooks,
       PaycheckCity, SurePayroll, OnPay) — porte fermee au sens strict du
       21/08, publiee quand meme sur le meme raisonnement volume/CPC que
       Virginia/Alaska/North Dakota/Wyoming/Mississippi (decision PDG du
       11/09).

       ── L'ANGLE DE CETTE PAGE ────────────────────────────────────────────
       New Hampshire est le 6e Etat du site sans impot sur le revenu du
       travail, mais avec un fait distinctif recent : jusqu'en 2024 l'Etat
       taxait les INTERETS ET DIVIDENDES (pas les salaires) a 3% ; cette taxe
       a ete integralement abrogee a compter des periodes fiscales ouvertes
       apres le 31 decembre 2024. Depuis le 1er janvier 2025, et donc pour
       toute l'annee 2026 modelisee ici, le New Hampshire n'a plus AUCUNE
       taxe sur le revenu, ni sur les salaires (jamais taxes) ni sur les
       revenus de placement (desormais abroges). C'est un angle editorial
       fort : contrairement au Wyoming/Dakota du Sud/Texas (jamais eu
       d'impot sur le revenu des salaires), le New Hampshire vient de
       *devenir* un Etat sans aucun impot sur le revenu, ce que la page
       explique.

       1. AUCUN IMPOT SUR LE REVENU DES SALAIRES (jamais eu), ET ABROGATION
          DE LA TAXE SUR LES INTERETS/DIVIDENDES EN 2025 (recente). New
          Hampshire Department of Revenue Administration, page "Taxes at a
          Glance - Interest & Dividends Tax"
          (https://www.revenue.nh.gov/taxes-glance/interest-dividends-tax),
          site bloquant les requetes automatisees directes (curl et
          PowerShell Invoke-WebRequest : HTTP 403 tous les deux, meme
          User-Agent navigateur) — lue via l'instantane Wayback Machine du
          2026-09-20 (http://web.archive.org/web/20260920113242/
          https://www.revenue.nh.gov/taxes-glance/interest-dividends-tax),
          capture verifiee HTTP 200, contenu du site officiel du DRA
          (bandeau, navigation, coordonnees identiques au site en direct),
          verbatim :
            "The State of New Hampshire does not have an income tax on an
             individual's reported W-2 wages."
            "The I&D Tax was repealed for taxable periods beginning after
             December 31, 2024."
            "Effective for taxable periods beginning after December 31,
             2024, the Interest and Dividends tax is repealed."
          Recoupement independant (WebSearch, plusieurs cabinets fiscaux
          tiers — McLane Middleton, CBIZ, Albin Randall and Bennett — tous
          confirmant la meme date d'abrogation) : utilise en RECOUPEMENT
          seulement, jamais comme source du chiffre lui-meme, conformement a
          la regle du projet.

       2. ASSURANCE CHOMAGE — ENTIEREMENT A LA CHARGE DE L'EMPLOYEUR, comme
          22 des 23 Etats deja publies (seul l'Alaska partage la charge).
          New Hampshire Employment Security (NHES), page "Employer Claims &
          Taxes" (https://www.nhes.nh.gov/employers/employer-claims-taxes),
          meme blocage HTTP 403 direct — lue via l'instantane Wayback du
          2026-01-05 (http://web.archive.org/web/20260105171503/
          https://www.nhes.nh.gov/employers/employer-claims-taxes), capture
          verifiee HTTP 200, verbatim :
            "Each new employer starts with a new employer tax rate of 2.7%
             which is paid on the first $14,000 in annual wages paid to
             each employee."
            "The New Hampshire new employer tax rate is 2.7% Minus any Fund
             Balance Reduction in place for the applicable quarter"
          Le taux 2,7% est le taux NOUVEL EMPLOYEUR avant reduction
          eventuelle liee au solde du fonds ; les employeurs etablis paient
          un taux experience-rated different. Aucune mention d'une part
          salariale nulle part sur cette page ni dans les pages liees
          (Tax Rate Chart, formulaires employeur) : la charge ne sort donc
          jamais d'un bulletin de paie (pas d'entree employeePrograms).
          Instantane date de janvier 2026 plutot que septembre : le plafond
          de 14 000 $ est stable au New Hampshire depuis 2011 (aucune
          modification legislative trouvee pour 2026 lors du recoupement
          WebSearch), retenu comme fiable pour toute l'annee 2026.

       3. AUCUN IMPOT LOCAL SUR LE REVENU. Aucune ville ni aucun comte du New
          Hampshire ne leve d'impot sur le revenu — l'absence meme d'impot
          d'Etat sur les salaires (source 1 ci-dessus) rend structurellement
          impossible une surtaxe locale assise dessus ; recoupe par les
          memes cabinets fiscaux tiers que la source 1, aucun ne mentionne
          de taxe municipale sur le revenu du travail. Meme discipline de
          prudence que l'Alaska/la Georgie/le Dakota du Nord/le Mississippi.
       ----------------------------------------------------------------------- */
    "new-hampshire": {
      name: "New Hampshire",
      abbr: "NH",
      incomeTax: { hasIncomeTax: false }
    },

    /* -----------------------------------------------------------------------
       NEW MEXICO — ajoute 2026-09-30, 25e Etat. CSV SEMrush du 01/09 :
       "new mexico paycheck calculator" KD 11. SERP reelle (WebSearch
       2026-09-30) : ADP, Indeed Flex, SmartAsset, QuickBooks, Gusto,
       Fingercheck, PaycheckCity, SurePayroll + un petit outil (treasury.sh) —
       porte quasi fermee, publie sur la decision PDG du 11/09 (volume/CPC).

       1. LE BAREME DE RETENUE 2026. "FYI-104, New Mexico Withholding Tax,
          Effective January 1, 2026" (REV. 11/2025), New Mexico Taxation and
          Revenue Department, telecharge le 2026-09-30 depuis
          https://realfile.tax.newmexico.gov/FYI-104.pdf (HTTP 200,
          780 041 octets). Table 7, « ANNUAL », page 7, pdftotext -raw ET
          -layout, colonne par colonne. Verbatim :
            (a) SINGLE   : "Not Over $ 8,050 $0.00" ; "8,050 13,550 1.5% 8,050" ;
                           "13,550 20,550 82.50 + 3.2% 13,550" ;
                           "20,550 24,550 306.50 + 3.2% 20,550" ;
                           "24,550 33,550 434.50 + 4.3% 24,550" ;
                           "33,550 41,550 821.50 + 4.3% 33,550" ;
                           "41,550 58,550 1,165.50 + 4.7% 41,550" ;
                           "58,550 74,550 1,964.50 + 4.7% 58,550" ;
                           "74,550 218,050 2,716.50 + 4.9% 74,550" ;
                           "218,050 and over 9,748.00 + 5.9% 218,050"
            (b) MARRIED  : "Not Over $ 16,100 $0.00" ; "16,100 24,100 1.5%" ;
                           "24,100 32,100 120.00 + 3.2%" ; "32,100 41,100 376.00 + 3.2%" ;
                           "41,100 57,100 664.00 + 4.3%" ; "57,100 66,100 1,352.00 + 4.3%" ;
                           "66,100 102,100 1,739.00 + 4.7%" ; "102,100 116,100 3,431.00 + 4.7%" ;
                           "116,100 331,100 4,089.00 + 4.9%" ; "331,100 and over 14,624.00 + 5.9%"
            (c) HEAD of HOUSEHOLD : "Not Over $ 12,075 $0.00" ; "12,075 20,075 1.5%" ;
                           "20,075 28,075 120.00 + 3.2%" ; "28,075 37,075 376.00 + 3.2%" ;
                           "37,075 53,075 664.00 + 4.3%" ; "53,075 62,075 1,352.00 + 4.3%" ;
                           "62,075 98,075 1,739.00 + 4.7%" ; "98,075 112,075 3,431.00 + 4.7%" ;
                           "112,075 327,075 4,089.00 + 4.9%" ; "327,075 and over 14,624.00 + 5.9%"
          RECOUPEMENT ARITHMETIQUE de chaque ligne (fait a la main le
          2026-09-30) : la base imprimee de chaque tranche egale la base de la
          precedente + largeur x taux. Single : 5 500 x 1,5 % = 82,50 ;
          7 000 x 3,2 % = 224 -> 306,50 ; 4 000 x 3,2 % = 128 -> 434,50 ;
          9 000 x 4,3 % = 387 -> 821,50 ; 8 000 x 4,3 % = 344 -> 1 165,50 ;
          17 000 x 4,7 % = 799 -> 1 964,50 ; 16 000 x 4,7 % = 752 -> 2 716,50 ;
          143 500 x 4,9 % = 7 031,50 -> 9 748,00. Married : 8 000 x 1,5 % =
          120 ; 8 000 x 3,2 % = 256 -> 376 ; 9 000 x 3,2 % = 288 -> 664 ;
          16 000 x 4,3 % = 688 -> 1 352 ; 9 000 x 4,3 % = 387 -> 1 739 ;
          36 000 x 4,7 % = 1 692 -> 3 431 ; 14 000 x 4,7 % = 658 -> 4 089 ;
          215 000 x 4,9 % = 10 535 -> 14 624. Head of household : memes
          largeurs et memes bases que Married, decalees de 12 075 au lieu de
          16 100. Les 9 lignes imprimees se replient en SIX taux distincts
          (1,5 / 3,2 / 4,3 / 4,7 / 4,9 / 5,9 %) : le tableau de l'agence
          repete le meme taux sur deux lignes consecutives.

          MODELISATION. Le moteur applique deja « revenu - deduction, puis
          tranches ». La tranche « Not Over 8 050 $ = 0 $ » de l'agence EST
          donc la "deduction standard" du moteur (8 050 / 16 100 / 12 075),
          et les tranches sont exprimees en surplus au-dessus de ce seuil :
            single          : [5 500, 16 500, 33 500, 66 500, 210 000, Inf]
            marriedJoint    : [8 000, 25 000, 50 000, 100 000, 315 000, Inf]
            headOfHousehold : [8 000, 25 000, 50 000, 100 000, 315 000, Inf]
          (ex. single : 13 550 - 8 050 = 5 500 ; 24 550 - 8 050 = 16 500 ;
          41 550 - 8 050 = 33 500 ; 74 550 - 8 050 = 66 500 ; 218 050 - 8 050
          = 210 000.) Test croise a la main : 75 000 $ single -> 2 716,50 +
          (75 000 - 74 550) x 4,9 % = 2 716,50 + 22,05 = 2 738,55 $.

          LE FAIT A NE PAS INVENTER : les montants 8 050 / 16 100 / 12 075
          sont exactement la MOITIE des deductions standard federales 2026
          (16 100 / 32 200 / 24 150) - simple constat arithmetique. FYI-104
          dit seulement que les tables "have been updated to reflect the
          standard deduction for the year" ; il ne dit PAS pourquoi la moitie,
          et la page ne l'explique pas. FYI-104 dit aussi que la retenue est
          "an estimate of an employee or individual's New Mexico income tax
          liability", credite ensuite contre l'impot reel.

          SALAIRES SUPPLEMENTAIRES (non modelises) : "If the federal
          withholding is calculated using a flat percent, a flat 5.9% of the
          supplemental wage or fringe benefit amount should be withheld for
          state tax purposes."

       2. AUCUN IMPOT LOCAL. FYI-104 (10 pages) ne contient
          aucune table locale, municipale ou de comte : recherche plein texte
          des mots local/city/county/municipal/cities -> seules occurrences
          "local district office" et "local tax offices". Meme discipline que
          la Virginie (absence dans un document officiel exhaustif) ; la page
          le dit en ces termes et ne pretend pas a une verification
          juridique exhaustive de chaque municipalite.

       3. ASSURANCE CHOMAGE - EMPLOYEUR SEUL. New Mexico Department of
          Workforce Solutions (dws.state.nm.us / dws.nm.gov : HTTP 403 a
          toute requete automatisee, curl comme WebFetch), lue via
          l'instantane Internet Archive du 2026-04-21 de
          /en-us/Unemployment/Unemployment-for-an-Individual/What-You-Should-
          Know-About-UI/UI-Taxes, verbatim : "As an employer, you pay UI taxes
          to fund UI benefits." Plafond de salaire 2026, meme site, instantane
          du 2026-06-15 de /UI-Tax-Information, verbatim : "The taxable wage
          base for wages paid during calendar year 2026 is $34,800.00".
          Aucun taux salarie n'apparait : pas d'entree employeePrograms.

       4. PAS DE PFML / SDI MODELISE. La page « Paid Family and Medical Leave
          (PFML) » du DWS, instantane du 2026-05-10, decrit uniquement un
          groupe de travail charge de formuler des recommandations
          ("a task force to develop recommendations for the enactment and
          implementation of a PFML Act") - pas un programme qui preleve des
          cotisations. FYI-104 ne liste aucune retenue de ce type. Recherche
          web (non retenue comme source du fait) : le projet HB 11 est mort en
          commission du Senat en 2025. La page reste prudente : elle dit ce
          que la page de l'Etat decrit, pas plus.

       5. FRAIS DES ACCIDENTS DU TRAVAIL (NON MODELISE, MENTIONNE). Taxation and
          Revenue Department, "Withholding Tax and Workers Compensation"
          (https://www.tax.newmexico.gov/businesses/withholding-tax-and-
          workers-compensation/, HTTP 200, lue le 2026-09-30), verbatim :
          "every employee covered by the Workers' Compensation Act, is
          assessed a fee for funding the administration of the Workers'
          Compensation Administration (Section 52-5-19 NMSA 1978)". Barème :
          Employee "prior to July 1, 2025, 2.00; beginning July 1, 2025 and
          prior to July 1, 2028, $2.25". La page TRD ne dit PAS "per quarter" ni
          "deduit du salaire" : ces deux faits viennent des instructions WC-1
          de l'agence (rpd-41108.pdf, montants perimes de 2004), verbatim "the fee is
          $4.30 per quarter for each covered employee" et "$2 should be deducted
          from the wages of the employee". 4 x 2,25 $ = 9 $ par an au maximum est
          NOTRE multiplication, dite comme telle sur la page (controle du 30/09).
          Les trois pages DWS sont liees par leur instantane Internet Archive dans
          .tooling/lib/sources.js. Non modelise :
          le moteur n'a pas de champ « dollars par trimestre », et 9 $ par an
          ne justifient pas d'en creer un ; la page le divulgue.
       ----------------------------------------------------------------------- */
    "new-mexico": {
      name: "New Mexico",
      abbr: "NM",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 8050,
          marriedJoint: 16100,
          headOfHousehold: 12075
        },
        brackets: {
          single:          [[5500, 0.015], [16500, 0.032], [33500, 0.043], [66500, 0.047], [210000, 0.049], [Infinity, 0.059]],
          marriedJoint:    [[8000, 0.015], [25000, 0.032], [50000, 0.043], [100000, 0.047], [315000, 0.049], [Infinity, 0.059]],
          headOfHousehold: [[8000, 0.015], [25000, 0.032], [50000, 0.043], [100000, 0.047], [315000, 0.049], [Infinity, 0.059]]
        }
      }
    },

    /* -----------------------------------------------------------------------
       RHODE ISLAND - 26e Etat, ajoute 2026-09-30. Sources officielles lues le
       jour meme.

       ⚠️ COMMENT ELLES ONT ETE LUES. tax.ri.gov et dlt.ri.gov sont derriere
       Cloudflare : HTTP 403 a curl (avec User-Agent navigateur), a WebFetch, a
       Chromium headless, et a un Chrome reel visible - quatre methodes, quatre
       refus (« Performing security verification »). Les documents ont donc ete
       lus dans leurs instantanes Internet Archive (HTTP 200, octets bruts
       « id_ »), qui sont les fichiers de l'Etat eux-memes :
         - 2026 Withholding Tax Booklet (PDF, 601 205 octets), instantane du
           2026-08-04, « Updated as of 11/04/2025 » ;
         - communique DLT du 2025-12-18, instantane du 2026-04-15 ;
         - page « TDI / TCI For Employers », instantane du 2026-08-09.

       1. BAREME DE RETENUE 2026 - tax.ri.gov, « 2026 RHODE ISLAND EMPLOYER'S
          INCOME TAX WITHHOLDING TABLES » (tax.ri.gov/sites/g/files/xkgbur541/
          files/2025-12/2026%20Withholding%20Tax%20Booklet.pdf), p. 9-10.
          Verbatim : « TABLES ARE FOR ALL FILING STATUS TYPES ». Table 7 -
          ANNUAL PAYROLL PERIOD : « $0.00 PLUS 3.75% » jusqu'a 82 050 $ ;
          « 3,076.88 PLUS 4.75% » de 82 050 $ a 186 450 $ ; « 8,035.88 PLUS
          5.99% » au-dela de 186 450 $. Recoupe a la main : 82 050 x 3,75 % =
          3 076,875 (imprime 3 076,88) ; 3 076,875 + 104 400 x 4,75 % =
          8 035,875 (imprime 8 035,88). Les tables hebdomadaire, bimensuelle,
          mensuelle... donnent les memes taux. Un seul bareme pour TOUS les
          statuts : le modele n'a donc qu'une seule serie de tranches, copiee
          pour les trois statuts.

          Etapes de la methode en pourcentage (p. 9), verbatim : « (1.)
          Multiply the amount of one withholding exemption (see table above)
          by the number of exemptions and allowances claimed by the employee ;
          (2.) Subtract the amount from the employee's wages ; (3.) Determine
          the amount to be withheld from the appropriate rate table ». Montant
          annuel d'une exemption : « Annually.... $ 1,000.00 » ; « Annual wages
          are more than.... $ 290,800.00 ...... $0.00 ». Et p. 22 (RI W-4) :
          « if your annual wages exceed $290,800, your exemption amount will be
          phased out and be equal to zero ». C'est une FALAISE, pas une pente :
          a 290 800 $ pile l'exemption existe encore ; a 290 801 $ elle vaut
          0 $ (impot +60 $ d'un coup). Modelisee comme standardDeduction 1 000 $
          (UNE exemption = le salarie) + deductionPhaseOut 290 800 $, la meme
          mecanique que l'Illinois : le moteur compare « base > seuil ».
          Le calculateur ne demande pas de personnes a charge : une seule
          exemption, dite sur la page. Exemple imprime p. 9 recalcule :
          2 195,00 - 19,23 = 2 175,77 ; 1 578 x 3,75 % = 59,18 ; 597,77 x 4,75 %
          = 28,39 ; total 87,57 - le vocabulaire et l'ordre des etapes sont
          bien ceux modelises.

          Salaires supplementaires : « The Supplemental withholding rate is
          5.99%. » Non modelises, mentionnes sur la page.

       2. TDI / TCI - PART SALARIEE, MODELISEE (employeePrograms). Rhode Island
          Department of Labor and Training, communique « 2026 Tax Rates for
          Unemployment Insurance and Temporary Disability Insurance »,
          publie le 2025-12-18, verbatim : « The 2026 TDI Taxable Wage Base for
          Rhode Island employees will be $100,000 in 2026 », « The TDI
          contribution rate will be set at 1.1 percent for calendar year 2026 »,
          « The maximum TDI contribution in 2026 will be $1,100.00 » et « TDI is
          paid by employees, not employers, through a payroll tax. » Meme
          agence, page « TDI / TCI For Employers » : « Taxable Wage Base -
          $100,000 for 2026; Tax Rate - 1.1% employee wage deduction » et « TDI/
          TCI are financed entirely by payroll deductions ». Recoupement
          arithmetique fourni PAR L'AGENCE : « An individual working full-time,
          earning the minimum wage of $16.00 an hour, will pay a total of
          $366.08 in TDI contributions in 2026 » = 16 x 2 080 x 1,1 % = 366,08.
          Le communique dit aussi « TCI is not a separate state program; TCI is
          part of the TDI program » : UN SEUL prelevement couvre TDI et TCI.
          Le nombre de semaines de TCI est ecrit « seven weeks » dans le
          communique et « up to 8 weeks » sur la page employeurs : la page ne
          donne AUCUN nombre de semaines.

       3. ASSURANCE CHOMAGE - EMPLOYEUR SEUL. Meme communique, verbatim :
          « Worker benefits are funded entirely from state and federal UI taxes
          paid by Rhode Island employers. » Base salariale UI 2026 : « The 2026
          UI Taxable Wage Base for most employers will be $30,800 ». Pas
          d'entree employeePrograms pour le chomage. La « Job Development
          Assessment » (0,21 %) est aussi une charge employeur.

       4. PAS D'IMPOT LOCAL MODELISE. Le livret de retenue ne contient aucune
          table locale (les seules occurrences de « City » sont dans
          l'adresse du formulaire RI W-4). La page dit « lists no local income
          tax » et n'affirme pas avoir verifie chaque commune : aucun
          document officiel lu ne dit « Rhode Island n'a pas d'impot local sur
          le revenu » en toutes lettres.
       ----------------------------------------------------------------------- */
    "rhode-island": {
      name: "Rhode Island",
      abbr: "RI",
      incomeTax: {
        hasIncomeTax: true,
        /* Une exemption de 1 000 $ (le salarie), pas une deduction standard :
           l'agence n'en publie pas pour la retenue. Disparait au-dela de
           290 800 $ de salaire annuel (falaise). */
        standardDeduction: {
          single: 1000,
          marriedJoint: 1000,
          headOfHousehold: 1000
        },
        deductionPhaseOut: {
          single: 290800,
          marriedJoint: 290800,
          headOfHousehold: 290800
        },
        brackets: {
          single:          [[82050, 0.0375], [186450, 0.0475], [Infinity, 0.0599]],
          marriedJoint:    [[82050, 0.0375], [186450, 0.0475], [Infinity, 0.0599]],
          headOfHousehold: [[82050, 0.0375], [186450, 0.0475], [Infinity, 0.0599]]
        }
      },
      employeePrograms: [
        { label: "RI TDI/TCI (1.1%)", rate: 0.011, wageCap: 100000 }
      ]
    },

    /* -----------------------------------------------------------------------
       COLORADO - 27e Etat, ajoute 2026-09-30. Sources officielles lues le jour
       meme. tax.colorado.gov, famli.colorado.gov et cdle.colorado.gov
       repondent 403 a curl et a WebFetch : les documents ont ete lus dans
       leurs instantanes Internet Archive (octets bruts, `id_`, parfois
       gzip : `gunzip` puis pdftotext) ; les pages des villes (denvergov.org,
       auroragov.org, greenwoodvillage.com) repondent 200 en direct.

       1. L'IMPOT. Colorado Department of Revenue, « DR 1098 (10/21/25) - 2026
          Colorado Withholding Worksheet for Employers » (PDF, instantane
          Internet Archive du 2026-08-23 ; https://tax.colorado.gov/sites/tax/
          files/documents/DR_1098_Colorado_Withholding_Worksheet_for_Employees.pdf).
          Verbatim :
            « 1c Multiply line 1a by line 1b [annualized wages] »
            « 2a ... enter the appropriate amount based on the employee's
              expected filing status from IRS form W-4 Step 1(c): $11,000 if
              married filing jointly or qualifying surviving spouse; or
              $5,500 otherwise »
            « 2b Subtract line 2a from line 1c. If zero or less, enter zero »
            « 2c Multiply line 2b by 4.40% (0.044) »
          => retenue annuelle = max(0, salaire annualise - allocation) x 4,4 %.
          UN SEUL TAUX (plat), allocation 5 500 $ (celibataire ET chef de
          famille : « otherwise ») ou 11 000 $ (couple marie, declaration
          commune). Le moteur le modelise avec standardDeduction + un seul
          palier a 4,4 % : aucun mecanisme nouveau.

          ⚠️ C'EST UNE RETENUE, PAS L'IMPOT FINAL. Le revenu imposable
          Colorado part du revenu imposable FEDERAL (Individual Income Tax
          Guide, Part 2 : « Colorado imposes an income tax on the modified
          federal taxable income »), donc de la deduction standard federale
          (16 100 $ celibataire) et non de 5 500 $. Le DR 0004 le dit : la
          retenue calculee d'apres le W-4 « will generally result in a refund
          when you file your Colorado income tax return » (instantane du
          2026-02-08). Ce calculateur montre la RETENUE (ce que l'employeur
          prend de chaque paie), comme New Mexico et Rhode Island.
          Formulaire DR 0004 facultatif (Table 1, 1 emploi) : 14 000 $
          celibataire / 22 000 $ chef de famille / 30 000 $ couple marie.
          Non modelise ; dit sur la page.

       2. LE TAUX, PAR ANNEE. Colorado Individual Income Tax Guide (instantane
          du 2026-04-26), « Colorado Income Tax Rates » : 2019 4.5 % ; 2020
          4.55 % ; 2021 4.5 % ; 2022 4.4 % ; 2023 4.4 % ; 2024 4.25 % ; 2025
          4.4 %. Phrase : « The Colorado income tax rate varies by tax year. »
          La table s'arrete a 2025 : le 4,40 % de 2026 vient du DR 1098, pas de
          cette table. On N'ATTRIBUE PAS la baisse de 2024 a une cause (TABOR
          n'est pas nomme dans la table).

       3. FAMLI (assurance conges familiaux et medicaux) - PART SALARIEE.
          famli.colorado.gov/employers (instantane du 2026-01-18), verbatim :
            « The premiums are set to 0.88% of the employee's wage, with 0.44%
              paid by the employer and 0.44% paid by the employee. Some
              employers may choose not to deduct any premiums contributions
              from their employees' wages. »
            « Premiums are paid on wages up to the Federal Social Security
              Wage Cap. »
            « ... (0.44% of an employee's gross wages.) »
            « It is important to know employees are never required to pay more
              than 50% of the total premium. »
          Plafond = base salariale Social Security 2026 (184 500 $, meme
          valeur que fica.socialSecurity.wageBase ci-dessus ; un test egalise
          les deux). Maximum annuel = 0,0044 x 184 500 = 811,80 $.
          Hypothese du moteur : l'employeur deduit la part salariee.

       4. CHOMAGE - EMPLOYEUR SEUL. CDLE, « Premium Rates » (instantane du
          2025-12-05) : « Employers must pay annual premiums on the chargeable
          wages for each of their employees each calendar year. » ; base 2026 :
          « The 2026 chargeable wage base increased to $30,600 ». Pas
          d'entree employeePrograms pour le chomage.

       5. IMPOTS LOCAUX - NON MODELISES (montants fixes par mois, pas un
          pourcentage : le moteur ne sait pas les exprimer).
          - Denver, Tax Guide Topic No. 61 (PDF, 200 en direct, « Revised
            1/2021 ») : « ... liable for the Employee OPT to be withheld by the
            employer at a rate of $5.75 per month » pour un salarie qui recoit
            « at least five hundred dollars ($500) for a calendar month ».
          - Greenwood Village (greenwoodvillage.com, 200 en direct, 2026-09-30) :
            « Both portions are $2 per month for a total of $4 per month, and
            both apply when $250 or more is earned in a calendar month. »
          - Aurora (auroragov.org, 200 en direct, 2026-09-30) : « The city of
            Aurora Occupational Privilege Tax will be repealed effective Jan. 1,
            2025. » => PLUS de taxe a Aurora. Glendale et Sheridan : non lus,
            non cites.

       6. SALAIRES. Wage Withholding Tax Guide (Jan 2026, instantane du
          2026-02-28) : « Wages subject to Colorado wage withholding
          generally include any overtime compensation that may be exempted
          from federal withholding requirements under the One Big Beautiful
          Bill Act. » Le DR 1098 n'a AUCUNE ligne de taux supplementaire pour
          les primes. 401(k) : le guide ne le traite pas ; choix de modelisation
          (ordre federal), dit sur la page.
       ----------------------------------------------------------------------- */
    colorado: {
      name: "Colorado",
      abbr: "CO",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 5500,
          marriedJoint: 11000,
          headOfHousehold: 5500
        },
        brackets: {
          single:          [[Infinity, 0.044]],
          marriedJoint:    [[Infinity, 0.044]],
          headOfHousehold: [[Infinity, 0.044]]
        }
      },
      employeePrograms: [
        { label: "CO FAMLI (0.44%)", rate: 0.0044, wageCap: 184500 }
      ]
    },

    /* -----------------------------------------------------------------------
       ARIZONA - 28e Etat, ajoute 2026-10-02. Sources officielles lues le jour
       meme. azdor.gov et des.az.gov repondent 403 (Cloudflare) a curl, a
       WebFetch et a Chrome pilote : les documents ont ete lus dans leurs
       instantanes Internet Archive (octets bruts, `id_`, parfois gzip). Le
       texte de loi azleg.gov repond 200 en direct.

       1. LA RETENUE EST UN POURCENTAGE CHOISI PAR LE SALARIE, PAS UN BAREME.
          Arizona Form A-4, « Employee's Arizona Withholding Election 2026 »
          (ADOR 10121 (25) ; PDF, instantane du 2026-07-05 ; https://azdor.gov/
          sites/default/files/document/FORMS_WITHHOLDING_2026_A-4_f.pdf).
          Verbatim :
            « 1 Withhold from gross taxable wages at the percentage checked
              (check only one percentage): 0.5% 1.0% 1.5% 2.0% 2.5% 3.0% 3.5% »
            « If you do not give this form to your employer the department
              requires your employer to withhold 2.0% of your gross taxable
              wages. »
            « ... your "gross taxable wages" are the wages that will generally
              be in box 1 of your federal Form W-2. It is your gross wages less
              any pretax deductions, such as your share of health insurance
              premiums. »
          Page ADOR « Withholding Tax - Individual » (instantane du
          2026-08-27) : « If you as the new employee fails to complete Arizona
          Form A-4 within 5 days of hire, the employer must withhold Arizona
          income tax at the rate of 2.0% until you elects a different
          withholding rate. » et « Rates are a percentage of gross taxable
          wages. »
          A.R.S. 43-401(E) (azleg.gov, 200 en direct le 2026-10-02) : « Any
          employee failing to complete an election form as prescribed shall be
          deemed to have elected the withholding percentage prescribed by the
          department. »
          => LE MOTEUR MODELISE LE DEFAUT : 2,0 % de la paie apres cotisations
          avant impot (401(k)), pas de deduction, un seul palier, identique
          pour les trois statuts. Un salarie qui a rempli un A-4 avec un autre
          pourcentage (0,5 a 3,5 %) a une retenue differente : la page le dit
          et donne le tableau des sept choix a 75 000 $.

          Autres phrases du A-4 2026 / de la page ADOR utilisees par la page
          (relues le 2026-10-02 dans les PDF/HTML bruts) : « You may elect an
          Arizona withholding percentage of zero if you expect to have no
          Arizona income tax liability for the current year. Arizona tax
          liability is gross tax liability less any tax credits, such as the
          family tax credit, school tax credits, or credits for taxes paid to
          other states. » ; « Zero withholding does not relieve you from paying
          Arizona income taxes that might be due at the time you file ... you
          should promptly file a new Form A-4 and choose a withholding
          percentage that applies to you. » ; « To keep this election for the
          next calendar year, you must give your employer an updated Form A-4.
          If you do not, your employer may withhold Arizona income tax from
          your wages and salary until you submit an updated Form A-4. » ;
          « Check this box and enter an extra amount to be withheld from each
          paycheck » ; « The amount withheld is a percentage of your gross
          taxable wages from every paycheck » ; « Arizona law requires your
          employer to withhold Arizona income tax from your wages for work done
          in Arizona. » ; paragraphe « Voluntary Withholding Election by Certain
          Nonresident Employees » ; page ADOR : « The Arizona Form A-4 should not
          be submitted to ADOR. »

          Nonresidents (A-4 2026, verbatim) : « Compensation earned by
          nonresidents while physically working in Arizona for temporary periods
          is subject to Arizona income tax. However, under Arizona law,
          compensation paid to certain nonresident employees is not subject to
          Arizona income tax withholding. These nonresident employees need to
          review their situations and determine if they should elect to have
          Arizona income taxes withheld from their Arizona source compensation.
          Nonresident employees may request that their employer withhold Arizona
          income taxes by completing this form to elect Arizona income tax
          withholding. » Changement de situation : « ... if at any time during
          the current year conditions change so that you expect to have a tax
          liability, you should promptly file a new Form A-4 and choose a
          withholding percentage that applies to you. »

       2. L'IMPOT LUI-MEME. Meme page ADOR (2026-08-27) : « Keep in mind for
          tax year 2023 and beyond, the tax rate for Arizona taxable income is
          2.5% . » Form 140 Resident Personal Income Tax Return, instructions
          2025 (instantane du 2026-05-13), ligne 46 : « Multiply line 45 by
          2.5% (.025) and enter the result. » Deduction standard 2025 : single
          15 750 $ (« Single $ 15,750 »), mariage declaration commune 31 500 $,
          chef de famille 23 625 $. AUCUNE valeur 2026 de la deduction
          standard n'a ete lue : l'exemple de la page est donc declare « avec
          la deduction 2025 ». NON modelise dans le moteur (la retenue n'en
          depend pas).

       3. CHOMAGE - EMPLOYEUR SEUL. DES, « Payment Taxes - Overview »
          (instantane du 2025-10-30) : « State unemployment taxes are used
          solely for the payment of unemployment benefits and cannot be
          withheld from employees' wages. » Base : « Taxable wages are the
          first $8,000 ($7,000 in gross wages before January 1, 2023) in gross
          wages paid to each employee in a calendar year. » Page « Unemployment
          - Employer » (instantane du 2026-09-07) : « In Arizona, you are
          currently required by law to pay UI taxes on the first $8,000 in
          gross wages paid to each of your employees in a calendar year. »
          Pas d'entree employeePrograms.

       4. CE QUI N'EST PAS DANS LES SOURCES LUES : aucune prime d'invalidite
          ou de conge familial salariee (ni le A-4, ni la page de retenue, ni
          les instructions employeur n'en parlent ; l'absence n'est pas une
          preuve, la page le formule « we found no ») ; aucun impot local sur
          le revenu (la page ADOR de retenue ne decrit qu'un pourcentage
          d'Etat). Primes / heures sup : le A-4 parle de « gross taxable
          wages » (case 1 du W-2) sans regle distincte : non modelise,
          mentionne.
       ----------------------------------------------------------------------- */
    arizona: {
      name: "Arizona",
      abbr: "AZ",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: 0,
        brackets: {
          single:          [[Infinity, 0.02]],
          marriedJoint:    [[Infinity, 0.02]],
          headOfHousehold: [[Infinity, 0.02]]
        }
      }
    },

    /* -----------------------------------------------------------------------
       NEW JERSEY - 29e Etat, ajoute 2026-10-02. Les documents de la Division
       of Taxation (nj.gov/treasury/taxation) et du Department of Labor
       (nj.gov/labor) repondent 200 EN DIRECT, a curl avec un User-Agent de
       navigateur : lus dans leurs octets reels le 2026-10-02, pas dans
       Internet Archive.

       1. LA RETENUE. NJ-WT « New Jersey Income Tax Withholding Instructions »
          (revision « September 2025 », fichier nj.gov/treasury/taxation/pdf/
          current/njwt.pdf, Last-Modified 2025-12-03), p. 24, verbatim :
            « Withhold at Rate A  If Box 1 or 3 on Line 2 (Filing Status) is checked »
            « Withhold at Rate B  If Box 2, 4 or 5 is checked and Line 3 is blank »
            « Withhold at Rate Selected  If employee completes Line 3 »
          Allocation par periode : « Annual  $1,000 » (hebdo 19,20 $, mensuel
          83,30 $). Calcul : « Multiply the proper withholding allowance ...
          by the number of exemptions claimed by the employee ; Subtract this
          amount from the wages for the period to determine wages subject to
          withholding ; Refer to the New Jersey Withholding Rate Tables ».
          Cases du NJ-W4 : 1 Single, 2 Married/Civil Union Couple Joint,
          3 Married/Civil Union Partner Separate, 4 Head of Household,
          5 Qualifying Widow(er). => Single -> Table A ; Married joint et Head
          of Household -> Table B (ligne 3 vide).

       2. LES BAREMES. « TABLES FOR PERCENTAGE METHOD OF WITHHOLDING -
          Applicable to Wages, Salaries, and Commissions Paid on and after
          October 1, 2020 » (nj.gov/treasury/taxation/pdf/withholdingtables.pdf,
          lien direct du NJ-WT p. 24 ; Last-Modified 2022-03-22), table
          ANNUELLE, relue dans l'image du PDF le 2026-10-02 et recoupee dans le
          NJ-W4 (1-21, nj.gov/treasury/taxation/pdf/current/njw4.pdf, Last-
          Modified 2024-12-10), qui reimprime les memes tables A a E :
            Rate A (Single, Married separate) :
              0 - 20 000 : 1,5 % ; 20 000 - 35 000 : 300 + 2,0 % ;
              35 000 - 40 000 : 600 + 3,9 % ; 40 000 - 75 000 : 795 + 6,1 % ;
              75 000 - 500 000 : 2 930 + 7,0 % ; 500 000 - 1 000 000 :
              32 680 + 9,9 % ; au-dela : 82 180 + 11,8 %.
            Rate B (Married joint, Head of household, Qualifying widow(er)) :
              0 - 20 000 : 1,5 % ; 20 000 - 50 000 : 300 + 2,0 % ;
              50 000 - 70 000 : 900 + 2,7 % ; 70 000 - 80 000 : 1 440 + 3,9 % ;
              80 000 - 150 000 : 1 830 + 6,1 % ; 150 000 - 500 000 :
              6 100 + 7,0 % ; 500 000 - 1 000 000 : 30 600 + 9,9 % ; au-dela :
              80 100 + 11,8 %.
          Chaque montant de base imprime a ete RECOUPE A LA MAIN (base
          precedente + largeur x taux) : les 15 sont coherents, donc des
          tranches marginales ordinaires les reproduisent exactement. Les
          tables C, D et E (deux revenus, NJ-W4 ligne 3 + « Wage Chart ») ne
          sont PAS modelisees ; dit sur la page.
          ⚠️ CES TAUX DE RETENUE (1,5 % a 11,8 %) NE SONT PAS LES TAUX DE
          L'IMPOT : NJ-1040 2025 instructions (nj.gov/treasury/taxation/pdf/
          current/1040i.pdf, Last-Modified 2025-12-03), « New Jersey Tax Rate
          Schedules 2025 », Table A : .014 / .0175 / .035 / .05525 / .0637 /
          .0897 / .1075 ; Table B : .014 / .0175 / .0245 / .035 / .05525 /
          .0637 / .0897 / .1075. Le calculateur affiche la RETENUE.

       3. ALLOCATIONS (« exemptions »). Le NJ-W4 dit seulement « Total number
          of allowances you are claiming (see instructions) » ; aucun document
          lu ne dit combien en reclamer. MODELISATION : 1 allocation (1 000 $)
          pour Single et Head of household, 2 (2 000 $) pour Married joint -
          les memes exemptions que la ligne 6 de la NJ-1040 2025 (« You can
          claim a $1,000 exemption for yourself and your spouse/CU partner (if
          filing a joint return) »). Choix de modelisation, dit sur la page.
          Moteur : standardDeduction par statut (mecanique de Rhode Island).

       4. 401(k). NJ-WT p. 6 : « 401(k) contributions up to the federal limit »
          est dans la liste « Compensation Not Subject to Withholding », et
          p. 6 « Employee contributions to retirement plans other than a 401(k)
          in the year they are made » est dans celle des remunerations soumises.
          => le versement 401(k) reduit la base de l'Etat (comportement par
          defaut du moteur ; pas de taxesRetirementDeferrals). Au-dela de la
          limite federale : non modelise.

       5. PROGRAMMES SALARIES 2026 (NJ DOL, « Rate information, contributions,
          and due dates », nj.gov/labor/ea/employer-services/rate-info, lu le
          2026-10-02), ligne « Worker » : « U.I. D.I. W.F./S.W.F. F.L.I
          0.003825 0.0019 0.000425 0.0023 January 1, 2026 to December 31,
          2026 ». Bases : « 2026 Taxable Wage Base ( UI and WF/SWF - workers
          and employers, TDI - employers): $44,800 » ; « 2026 Taxable Wage Base
          (TDI , FLI - workers only): $171,100 » (communique NJDOL du
          2025-12-29, memes chiffres). NJ-WT p. 16 liste, dans la case 16 du W-2,
          « Unemployment Insurance Withholding », « Supplemental Workforce
          Fund », « Workforce Development Partnership Fund », « Disability
          Insurance » et « Family Leave Insurance (FLI) Contributions ».
          => 3 entrees : chomage + fonds de formation 0,3825 % + 0,0425 % =
          0,425 % sur 44 800 $ (max 190,40 $) ; SDI 0,19 % sur 171 100 $
          (max 325,09 $) ; FLI 0,23 % sur 171 100 $ (max 393,53 $).
          Hypothese du moteur : l'employeur deduit les trois ; les plans prives
          (SDI) ne sont pas modelises.

       6. NON MODELISE : primes (NJ-WT : « Total the employee's regular wage
          and supplemental wages and withhold at the appropriate rate based on
          the combined payment » si versees en meme temps ; sinon « Withhold
          from the supplemental wages without any exemption allowances » ;
          aucun taux forfaitaire), NJ-W4 lignes 3 (table C-E), 5 (montant
          supplementaire) et 6 (EXEMPT), reciprocite NJ-PA (NJ-165).
          AUCUN IMPOT LOCAL SUR LE REVENU decrit dans le NJ-WT (seules des
          taxes locales de Pennsylvanie y sont mentionnees) : la page dit « we
          found no », jamais « New Jersey has no ».
       ----------------------------------------------------------------------- */
    "new-jersey": {
      name: "New Jersey",
      abbr: "NJ",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 1000,
          marriedJoint: 2000,
          headOfHousehold: 1000
        },
        brackets: {
          single:          [[20000, 0.015], [35000, 0.02], [40000, 0.039], [75000, 0.061],
                            [500000, 0.07], [1000000, 0.099], [Infinity, 0.118]],
          marriedJoint:    [[20000, 0.015], [50000, 0.02], [70000, 0.027], [80000, 0.039],
                            [150000, 0.061], [500000, 0.07], [1000000, 0.099], [Infinity, 0.118]],
          headOfHousehold: [[20000, 0.015], [50000, 0.02], [70000, 0.027], [80000, 0.039],
                            [150000, 0.061], [500000, 0.07], [1000000, 0.099], [Infinity, 0.118]]
        }
      },
      employeePrograms: [
        { label: "NJ unemployment and workforce (0.425%)", rate: 0.00425, wageCap: 44800 },
        { label: "NJ disability insurance (0.19%)", rate: 0.0019, wageCap: 171100 },
        { label: "NJ family leave insurance (0.23%)", rate: 0.0023, wageCap: 171100 }
      ]
    },

    /* =======================================================================
       MASSACHUSETTS  -  lu le 2026-10-02 (mass.gov refuse curl/WebFetch : 403,
       donc Internet Archive, octets bruts `id_`, instantanes cites ci-dessous)
       -----------------------------------------------------------------------
       1. LA METHODE DE RETENUE. Massachusetts Circular M, « Income Tax
          Withholding Tables at 5.0% Effective January 1, 2026 », Rev. 12/25
          (PDF, instantane 2026-03-12 :
          web.archive.org/web/20260312193631id_/https://www.mass.gov/doc/
          massachusetts-circular-m-income-tax-withholding-tables-at-50-
          effective-january-1-2026/download). Couverture : « Percentage Method
          Tables updated to include 4% Surtax. » Page 12, « Percentage Methods
          for Wages (Not Including Supplemental Wage Payments) Paid from
          January 1, 2026 » :
            « 1. Subtract the amount deducted for the U.S. Social Security
              (FICA), Medicare, Massachusetts, United States or Railroad
              Retirement systems. The total amount subtracted may not exceed
              $2,000. »
            « 2. Subtract the total of the exemption factors »
            « 3. ... multiply the result by the number of periods in the year »
            « 4. ... If the result from step 3 is more than $1,107,750*,
              multiply that portion of the result in excess of $1,107,750 by
              9%. Then multiply that portion ... that does not exceed
              $1,107,750 by 5%. »
            « * This is the 2026 inflation-adjusted threshold for the 4%
              surtax. »
            « 6. If the employee will file as head of household ... subtract
              the head of household tax value ... annually: $120.00 »
            « Do not withhold from employees who claim one or more exemptions
              if their wages are less than: ... annually: $8,000. »
          Facteurs d'exemption annuels : « Claiming "1" ... f. Annually
          $4,400 » ; « more than "1" : $1,000 multiplied by number claimed,
          plus $3,400 ». « A claimed spouse counts as "4" exemptions »
          (en-tete des tables a tranches) -> salarie + conjoint = 5 exemptions
          = 1 000 x 5 + 3 400 = 8 400 $.
          VERIFICATION INDEPENDANTE (2026-10-02) : la table hebdomadaire de
          retenue du meme PDF (102 lignes de 10 $, 0 a 10 exemptions, 1 122
          cellules, lue en `pdftotext -raw`) est reproduite a 0,005 $ pres par
          cette formule annualisee (FICA deduite min(2 000/52, 7,65 % x milieu
          de ligne), exemptions (1 000 x n + 3 400)/52, 5 %) : 0 ecart > 0,011.
          Le 5 %, le plafond de 2 000 $ et les exemptions sont donc recoupes
          par l'agence elle-meme, pas seulement lus.
       2. MODELISATION.
          - taux : 5 % jusqu'a 1 107 750 $, 9 % au-dela (surtaxe de 4 %), les
            trois statuts.
          - deduction : exemptions 4 400 $ (celibataire, chef de famille) ou
            8 400 $ (couple : 5 exemptions). Hypothese dite sur la page : le
            conjoint n'a pas de salaire soumis a retenue et ne reclame pas
            sa propre exemption ; aucune personne a charge (le calculateur ne
            demande pas de nombre).
          - FICA deduite : ficaDeduction.cap = 2 000 (nouveau mecanisme du
            moteur : min(2 000, Social Security + Medicare retenus)).
            Le Circular dit « the total amount subtracted » : tout salaire
            annuel > ~26 144 $ en deduit donc 2 000 $. NB : « Massachusetts »
            dans cette liste designe les regimes de retraite de l'Etat, pas
            le PFML : le PFML n'est pas deduit.
          - chef de famille : credit de 120 $/an sur l'impot (etape 6), exprime
            par taxCredit (base 120, aucune extinction), plancher 0.
          - plancher : noWithholdingBelow 8 000 $ (nouveau mecanisme) : sous
            8 000 $ de salaire annuel, rien n'est retenu.
          - NON MODELISE : personnes a charge (exemption 1 000 $ chacune ;
            +1 si un enfant de moins de 12 ans, M-4), aveugle (110 $ de
            credit), etudiant (M-4 D), primes (Circular M, section G :
            5 % ou 9 % selon le cumul), pensions (M-4P).
       3. EXEMPTIONS ET M-4. Form M-4 (Rev. 3/24, instantane 2026-08-03,
          URL telle que lue, avec son suffixe) : « Your personal exemption.
          Enter "1" », « If married and if exemption for spouse is allowed,
          enter "4" in line 2 », « If you are married and if your spouse is
          subject to withholding, each may claim a personal exemption. »
       4. PROGRAMMES SALARIES 2026 - PFML. DFML, « Paid Family and Medical
          Leave employer contribution rates and calculator » (instantane
          2026-09-16 ; « Last updated: July 10, 2026 ») :
            « Employers with 25 or more covered individuals must send to DFML
            a contribution of 0.88% of eligible wages. ... Family leave Up to
            100% of the family leave contribution can be withheld from a
            covered individual's wages (0.18% of eligible wages). Medical
            leave Up to 40% of the medical leave contribution can be withheld
            from a covered individual's wages (0.28% of eligible wages). »
            Employeurs de moins de 25 : medical « Up to 100% ... (0.28%) ».
            « Individual contributions are capped by the Social Security
            taxable maximum. »
          -> 0,28 % + 0,18 % = 0,46 % MAXIMUM retenable, dans les deux
          tailles d'employeur, jusqu'au plafond Social Security (184 500 $).
          Un employeur PEUT prendre une part plus grande : 0,46 % est le plus
          que le salarie puisse payer. La page dit « up to ». La meme page
          annonce « New Massachusetts legislation (Chapter 101 of the Acts of
          2026) shifts employer contributions from medical leave to family
          leave, effective January 1, 2027 » : hors 2026, mentionne seulement.
       5. CHOMAGE ET AUTRES CONTRIBUTIONS. DUA, « Learn about employer
          contributions to DUA » (instantane 2025-12-13) : « Unemployment
          insurance (UI) contributions ... Subject employers are required by
          law to make quarterly UI contributions to the state UI Trust Fund »,
          EMAC (Employer Medical Assistance Contribution) et Workforce
          Training Fund sont aussi des contributions d'EMPLOYEUR. Aucune
          retenue salariale de chomage n'y est decrite -> non modelisee, dit
          « we found no worker-paid ... ».
       6. 401(k). DOR, « Massachusetts non-government pensions » (instantane
          2024-03-31) : « Contributions you made to your 401(k) plan or CODA
          through elective deferrals of your current compensation, other than
          contributions to a Roth 401(k) ... are excluded from your
          Massachusetts gross income for the year paid to the same extent as
          they are excluded from your federal gross income ». Le Circular M ne
          parle pas du 401(k) : choix de modelisation (le versement reduit la
          base, comportement par defaut du moteur), dit sur la page.
       7. IMPOT LOCAL. Aucun document lu (Circular M, M-4) ne decrit un impot
          local sur le revenu : la page dit « we found no », jamais
          « Massachusetts has no ».
       ----------------------------------------------------------------------- */
    massachusetts: {
      name: "Massachusetts",
      abbr: "MA",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 4400,
          marriedJoint: 8400,
          headOfHousehold: 4400
        },
        ficaDeduction: { cap: 2000 },
        noWithholdingBelow: 8000,
        taxCredit: {
          base: { single: 0, marriedJoint: 0, headOfHousehold: 120 },
          phaseOutStart: { single: 0, marriedJoint: 0, headOfHousehold: 0 },
          phaseOutRate: 0
        },
        brackets: {
          single:          [[1107750, 0.05], [Infinity, 0.09]],
          marriedJoint:    [[1107750, 0.05], [Infinity, 0.09]],
          headOfHousehold: [[1107750, 0.05], [Infinity, 0.09]]
        }
      },
      employeePrograms: [
        { label: "MA paid family and medical leave (0.46%)", rate: 0.0046, wageCap: 184500 }
      ]
    },

    /* =======================================================================
       MINNESOTA  -  lu le 2026-10-06 (revenue.state.mn.us et mn.gov/deed
       repondent 200 ; pl.mn.gov repond 405 « confirm you are human » a un
       navigateur headless : la page du Paid Leave est lue dans l'instantane
       Internet Archive cite plus bas, octets bruts `id_`)
       -----------------------------------------------------------------------
       1. LA METHODE DE RETENUE. Minnesota Department of Revenue, « 2026
          Minnesota Income Tax Withholding Instruction Booklet and Tax Tables
          - Start using this booklet Jan. 1, 2026 » (PDF, 77 pages,
          https://www.revenue.state.mn.us/sites/default/files/2025-12/
          wh-inst-26.pdf, telecharge et lu en `pdftotext` le 2026-10-06),
          page 34, « Computer Formula » : « This formula supersedes any
          formulas before Jan. 1, 2026. »
            Step 2 : salaire annuel = salaire x periodes par an.
            Step 3 : « Multiply the number of the employee's withholding
                     allowances by $5,300. »
            Step 4 : « Subtract the result in step 3 from the result in step
                     2. If zero or less, stop here. There is no tax to
                     withhold. »
            Step 6 : « You may round the amount to the nearest dollar. »
          « Chart for Step 5 » (resultat de l'etape 4 -> impot annuel) :
            celibataire : 4 700 a 38 010 : (x - 4 700) x 5,35 % ;
                          38 010 a 114 130 : 1 782,09 + 6,80 % de l'exces ;
                          114 130 a 207 850 : 6 958,25 + 7,85 % ;
                          au-dela de 207 850 : 14 315,27 + 9,85 %.
            marie       : 14 700 a 63 400 : (x - 14 700) x 5,35 % ;
                          63 400 a 208 180 : 2 605,45 + 6,80 % ;
                          208 180 a 352 630 : 12 450,49 + 7,85 % ;
                          au-dela de 352 630 : 23 789,82 + 9,85 %.
          Les colonnes « Add » se recoupent entre elles : 33 310 x 5,35 % =
          1 782,09 ; 1 782,09 + 76 120 x 6,80 % = 6 958,25 ; etc. (idem marie).
          VERIFICATION INDEPENDANTE (2026-10-06) : les tables imprimees du
          meme PDF (hebdomadaire, toutes les 2 semaines, 2 fois par mois,
          mensuelle, celibataire et marie, 11 colonnes de 0 a 10 allocations)
          sont reproduites par cette formule annualisee au milieu de chaque
          ligne : 6 666 valeurs lues (606 lignes de 20 $ de large ou moins x 11
          colonnes), ecart maximal 0,4996 $, c'est-a-dire que chaque valeur
          imprimee est la valeur de la formule arrondie au dollar. 66 valeurs
          (6 lignes) sont ecartees : `pdftotext` y inverse les bornes basse et
          haute (la borne haute lue inferieure a la basse), ce qui est un defaut
          de lecture du PDF, pas un autre taux. Le 5,35 %, le 6,80 %, le 7,85 %,
          le 9,85 %, les seuils et les 5 300 $ sont donc recoupes par l'agence elle-meme.
       2. LES ALLOCATIONS. Form W-4MN 2026 (Rev. 4/26,
          https://www.revenue.state.mn.us/sites/default/files/2026-04/
          w-4mn.pdf, lu le 2026-10-06), Section 1 : « A Enter "1" if no one
          else can claim you as a dependent » ; « B Enter "1" if ... You are
          single and have only one job / You are married, have only one job,
          and your spouse does not work » ; « C Enter "1" if you are married,
          or enter "0" if you are married and have either a working spouse or
          more than one job » ; « E Enter "1" if you will use the filing
          status Head of Household ». « If no Form W-4MN is in effect, the
          number of withholding allowances claimed will be zero. » Le booklet
          (p. 3) : « If the employee does not complete a Form W-4MN, you must
          withhold tax at the single filing status with zero allowances. »
          Le Department ne publie que deux tables (celibataire, marie) : un
          chef de famille non marie utilise la table celibataire avec une
          allocation de plus (etape E).
       3. MODELISATION.
          - celibataire : A + B = 2 allocations = 2 x 5 300 = 10 600 $.
          - marie, un seul emploi, conjoint sans salaire : A + B + C = 3
            allocations = 15 900 $, table « married ».
          - chef de famille : A + B + E = 3 allocations = 15 900 $, table
            « single ».
          - aucune personne a charge (etape D), aucune deduction detaillee
            (feuille « Itemized Deductions »), aucun revenu hors salaire.
          - la tranche a 0 % (0 a 4 700 $ celibataire, 0 a 14 700 $ marie) est
            modelisee comme une premiere tranche a taux 0.
          - NON MODELISE : le choix « Married, but withhold at higher Single
            rate », les allocations de deux emplois, la retenue
            supplementaire de la ligne 2 de la W-4MN, l'arrondi au dollar
            facultatif de l'etape 6, la retenue forfaitaire de 6,25 % sur les
            versements supplementaires (primes, heures supplementaires payees
            a part : booklet p. 7).
       4. 401(k). Minnesota Statutes 290.92, subd. 1 (1) (revisor.mn.gov, lu le
          2026-10-06) : « For purposes of this section, the term "wages" means
          the same as that term is defined in section 3401(a), (f), and (i) of
          the Internal Revenue Code. » Le moteur retranche donc le 401(k) classique
          de la base, comme pour l'impot federal. Choix de modelisation dit sur
          la page : le booklet lui-meme ne parle pas du 401(k) des salaries ; la
          page dit « same treatment », sans affirmer que l'IRC 3401 l'exclut.
       5. PAID LEAVE (Minnesota Paid Leave, DEED). pl.mn.gov, « Premium rate
          and contributions », instantane Internet Archive 2026-07-31
          (web.archive.org/web/20260731171530id_/https://pl.mn.gov/resources/
          calculators/premium-rate-and-contributions) :
            « For 2026 and 2027, the Paid Leave premium rate is 0.88%. This
            rate covers Family Leave (0.27%) and Medical Leave (0.61%). »
            « Employers can collect up to 0.44% of wages from employees to
            cover their portion of the premium. Employers can choose to cover
            more of the premium for some or all of their employees. »
            « Premiums are capped at the Old-Age, Survivors, and Disability
            Insurance (OASDI) limit. ... For Paid Leave, this means wages up
            to $185,000 are subject to premiums. »
            Petits employeurs : taux reduit de 0,66 % ; « The maximum
            contribution from employees in this case is the same as an
            employee of a large employer. »
          -> 0,44 % MAXIMUM retenable. PLAFOND : la page de l'agence dit
          « wages up to $185,000 » (arrondi : son code archive contient
          OASDI_LIMIT_2025 = 176000 pour 176 100 reels), mais la LOI dit,
          Minn. Stat. 268B.14 subd. 4 (revisor.mn.gov, lu le 2026-10-06) :
          « The maximum wages subject to premium in a calendar year is equal
          to the maximum earnings in that year subject to the FICA Old-Age,
          Survivors, and Disability Insurance tax. » -> 184 500 $ en 2026
          (releve par le controle independant). Le moteur applique la loi.
          « Up to » : un employeur peut prendre moins.
       6. CHOMAGE. mn.gov/deed, « Unemployment Insurance » (lu le 2026-10-06) :
          « Employers with covered employment must pay quarterly unemployment
          insurance tax into the Minnesota Unemployment Insurance Trust Fund
          ... This tax is a percentage of the taxable wages paid to employees
          and may not be withheld from employee wages. » -> aucune retenue de
          chomage salariee.
       7. IMPOT LOCAL. Aucun document lu (booklet, W-4MN, statut 290.92) ne
          decrit un impot local sur le revenu : la page dit « we found no »,
          jamais « Minnesota has no ». Reciprocite : le booklet (p. 5) parle des
          accords avec le Michigan et le Dakota du Nord (non modelise).
       ----------------------------------------------------------------------- */
    minnesota: {
      name: "Minnesota",
      abbr: "MN",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 10600,
          marriedJoint: 15900,
          headOfHousehold: 15900
        },
        brackets: {
          single:          [[4700, 0], [38010, 0.0535], [114130, 0.068], [207850, 0.0785], [Infinity, 0.0985]],
          marriedJoint:    [[14700, 0], [63400, 0.0535], [208180, 0.068], [352630, 0.0785], [Infinity, 0.0985]],
          headOfHousehold: [[4700, 0], [38010, 0.0535], [114130, 0.068], [207850, 0.0785], [Infinity, 0.0985]]
        }
      },
      employeePrograms: [
        { label: "MN paid leave (0.44%)", rate: 0.0044, wageCap: 184500 }
      ]
    },

    /* =======================================================================
       INDIANA  -  lu le 2026-10-06 (in.gov/dor, in.gov/dwd : HTTP 200 ;
       forms.in.gov repond 403 « Attention Required » (Cloudflare) a tout
       client automatise, y compris un navigateur : le formulaire WH-4 est lu
       dans l'instantane Internet Archive cite plus bas, octets bruts id_)
       -----------------------------------------------------------------------
       1. LA METHODE DE RETENUE. Indiana Department of Revenue, « Departmental
          Notice #1 - How to Compute Withholding for State and County Income
          Tax », « Effective Oct. 1, 2026 (R47 / 10-26) » (PDF,
          https://www.in.gov/dor/files/dn01.pdf, telecharge et lu en
          pdftotext le 2026-10-06). Citations :
            « For 2026, the state adjusted gross income tax rate for
            individuals is 2.95%. »
            « Each employee is entitled to deduct $1,000 per year per exemption
            claimed on line 5 of his/her Form WH-4. »
            « Most employees are entitled to deduct $1,500 per year per
            qualifying dependent exemption claimed on line 6 ... »
            (3 000 $ par enfant adopte, ligne 8 ; non modelise.)
            Exemple imprime : « Gross Income $800.00 - Total Deduction Constant
            -326.92 = Taxable Income $473.08 ; State Tax to Withhold $473.08 x
            .0295 = $13.96 ; County Tax to Withhold $473.08 x .01 = $4.73 ».
          => un taux PLAT de 2,95 % et UNE SEULE base imposable pour l'Etat et
          le comte : (salaire - exemptions). Il n'y a ni tranche, ni deduction
          standard federale.
          Le meme document dit : « Indiana does not follow the allowance for
          no withholding permitted for federal purposes under IRC 3402(n). »
       2. LES EXEMPTIONS (Form WH-4, State Form 48845, R10 / 8-23, instantane
          Internet Archive 2025-06-12 :
          web.archive.org/web/20250612092821id_/https://forms.in.gov/download.aspx?id=2702).
          Le Notice 2026 renvoie aux memes numeros de ligne (5, 6, 7, 8) que
          cette revision : meme structure. Citations : « 1. You are entitled to
          one exemption. » ; « 2. If you are married and your spouse does not
          claim his/her exemption, you may claim it, enter "1" » ; « 5. Add
          lines 1, 2, 3, and 4. » ; instructions : « You are allowed to claim
          one exemption for yourself and one for your spouse (if he/she does not
          claim the exemption for him/herself). »
       3. MODELISATION.
          - celibataire : ligne 1 = 1 exemption = 1 000 $.
          - marie, conjoint sans salaire : lignes 1 + 2 = 2 exemptions = 2 000 $
            (le conjoint ne reclame pas la sienne, hypothese deja prise pour le
            Minnesota).
          - chef de famille : le WH-4 n'a pas de statut « head of household » :
            1 exemption = 1 000 $, aucune personne a charge.
          - NON MODELISE : personnes a charge (ligne 3, 1 000 $ chacune ; ligne
            6, 1 500 $ ; ligne 7 ; ligne 8, 3 000 $), 65 ans ou plus / aveugle
            (ligne 4), retenue supplementaire (lignes 9 et 10), travailleur
            non resident, regles des 30 jours (WH-4AFF).
       4. L'IMPOT DE COMTE (LIT) - le point que le moteur n'avait pas.
          Departmental Notice #1 (meme document) : « Withholding agents should
          withhold county tax based on the employee's Indiana county of
          residence as of Jan. 1 of the tax year. If the employee resides
          out-of-state on Jan. 1 but has his or her principal place of work or
          business in an Indiana county as of Jan. 1, then the withholding agent
          should withhold for the Indiana county of the principal place of work
          or business. » Les 92 comtes ont un taux (tableau « Indiana County
          Tax Rates: Effective Oct. 1, 2026 », p. 5 ; 0,5 % a 3,0 %), recopies
          ci-dessous par script depuis le texte du PDF puis recoupes par
          .tooling/test/verif-comtes-in.js (qui relit le PDF en ligne). Un seul
          comte porte l'asterisque (« changed since Departmental Notice #1 was
          issued on Jan. 1, 2026 ») : Boone, 0,0171. Le moteur ajoute donc UNE
          ligne « <Comte> County income tax » = taux x la meme base que l'Etat.
          Choix par defaut, DIT sur la page : Marion (Indianapolis), 0,0202 ;
          un selecteur de comte sur la page donne les 91 autres. Le comte est
          celui du 1er janvier, pas celui d'aujourd'hui.
          Bulletin IB #33 (December 2024, https://www.in.gov/dor/files/ib33.pdf) :
          « Employees who are residents of reciprocal states are subject to LIT
          in the same manner as residents of nonreciprocal states. »
       5. RECIPROCITE. IB #33 : « Indiana has established reciprocity agreements
          with Kentucky, Michigan, Ohio, Pennsylvania, and Wisconsin concerning
          the collection of income tax from nonresidents employed in Indiana. »
          Le salarie remplit le formulaire WH-47 aupres de son employeur. Non
          modelise (la page suppose un salarie qui reside en Indiana).
       6. 401(k). Le Notice 2026 parle de « gross income » et ne dit rien du
          401(k) des salaries : le moteur retranche le 401(k) classique de la base,
          comme pour l'impot federal. Choix de modelisation DIT sur la page, pas
          une regle lue.
       7. CHOMAGE. DWD, « Hired an Employee » (in.gov/dwd, lu le 2026-10-06) :
          « Employees do NOT pay into UI. No money is deducted from employee
          paychecks for UI benefits in Indiana. » Aucune retenue de chomage.
       8. AUCUN PROGRAMME SALARIE. Aucun document lu (Notice #1, WH-4, IB #33,
          guide DWD) ne decrit un conge paye d'Etat, une assurance invalidite
          d'Etat ou un impot de ville : la page dit « we found no », jamais
          « Indiana has no ».
       ----------------------------------------------------------------------- */
    indiana: {
      name: "Indiana",
      abbr: "IN",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 1000,
          marriedJoint: 2000,
          headOfHousehold: 1000
        },
        brackets: {
          single:          [[Infinity, 0.0295]],
          marriedJoint:    [[Infinity, 0.0295]],
          headOfHousehold: [[Infinity, 0.0295]]
        },
        /* Departmental Notice #1, effective Oct. 1, 2026 : cle -> [nom, taux]. */
        countyTax: {
          defaultCounty: "marion",
          rates: {
            "adams": ["Adams", 0.016],
            "allen": ["Allen", 0.0159],
            "bartholomew": ["Bartholomew", 0.0175],
            "benton": ["Benton", 0.0179],
            "blackford": ["Blackford", 0.025],
            "boone": ["Boone", 0.0171],
            "brown": ["Brown", 0.025234],
            "carroll": ["Carroll", 0.024733],
            "cass": ["Cass", 0.0295],
            "clark": ["Clark", 0.02],
            "clay": ["Clay", 0.0235],
            "clinton": ["Clinton", 0.0265],
            "crawford": ["Crawford", 0.0165],
            "daviess": ["Daviess", 0.015],
            "dearborn": ["Dearborn", 0.014],
            "decatur": ["Decatur", 0.0245],
            "dekalb": ["DeKalb", 0.0213],
            "delaware": ["Delaware", 0.015],
            "dubois": ["Dubois", 0.012],
            "elkhart": ["Elkhart", 0.02],
            "fayette": ["Fayette", 0.0282],
            "floyd": ["Floyd", 0.0189],
            "fountain": ["Fountain", 0.021],
            "franklin": ["Franklin", 0.017],
            "fulton": ["Fulton", 0.0288],
            "gibson": ["Gibson", 0.013],
            "grant": ["Grant", 0.0275],
            "greene": ["Greene", 0.0235],
            "hamilton": ["Hamilton", 0.011],
            "hancock": ["Hancock", 0.0194],
            "harrison": ["Harrison", 0.01],
            "hendricks": ["Hendricks", 0.017],
            "henry": ["Henry", 0.0202],
            "howard": ["Howard", 0.0235],
            "huntington": ["Huntington", 0.0195],
            "jackson": ["Jackson", 0.021],
            "jasper": ["Jasper", 0.02864],
            "jay": ["Jay", 0.025],
            "jefferson": ["Jefferson", 0.0103],
            "jennings": ["Jennings", 0.025],
            "johnson": ["Johnson", 0.014],
            "knox": ["Knox", 0.017],
            "kosciusko": ["Kosciusko", 0.01],
            "lagrange": ["LaGrange", 0.0165],
            "lake": ["Lake", 0.015],
            "laporte": ["LaPorte", 0.0145],
            "lawrence": ["Lawrence", 0.0175],
            "madison": ["Madison", 0.0225],
            "marion": ["Marion", 0.0202],
            "marshall": ["Marshall", 0.0125],
            "martin": ["Martin", 0.025],
            "miami": ["Miami", 0.0254],
            "monroe": ["Monroe", 0.0214],
            "montgomery": ["Montgomery", 0.0265],
            "morgan": ["Morgan", 0.0272],
            "newton": ["Newton", 0.01],
            "noble": ["Noble", 0.0175],
            "ohio": ["Ohio", 0.02],
            "orange": ["Orange", 0.0175],
            "owen": ["Owen", 0.025],
            "parke": ["Parke", 0.0265],
            "perry": ["Perry", 0.014],
            "pike": ["Pike", 0.012],
            "porter": ["Porter", 0.005],
            "posey": ["Posey", 0.0145],
            "pulaski": ["Pulaski", 0.0285],
            "putnam": ["Putnam", 0.023],
            "randolph": ["Randolph", 0.03],
            "ripley": ["Ripley", 0.0238],
            "rush": ["Rush", 0.0215],
            "st-joseph": ["St. Joseph", 0.0175],
            "scott": ["Scott", 0.0216],
            "shelby": ["Shelby", 0.017],
            "spencer": ["Spencer", 0.008],
            "starke": ["Starke", 0.0171],
            "steuben": ["Steuben", 0.0199],
            "sullivan": ["Sullivan", 0.017],
            "switzerland": ["Switzerland", 0.0145],
            "tippecanoe": ["Tippecanoe", 0.0128],
            "tipton": ["Tipton", 0.026],
            "union": ["Union", 0.0275],
            "vanderburgh": ["Vanderburgh", 0.0125],
            "vermillion": ["Vermillion", 0.015],
            "vigo": ["Vigo", 0.02],
            "wabash": ["Wabash", 0.029],
            "warren": ["Warren", 0.0212],
            "warrick": ["Warrick", 0.01],
            "washington": ["Washington", 0.02],
            "wayne": ["Wayne", 0.0125],
            "wells": ["Wells", 0.021],
            "white": ["White", 0.0232],
            "whitley": ["Whitley", 0.016829]
          }
        }
      }
    },

    /* =======================================================================
       OREGON  -  lu le 2026-10-06 (oregon.gov/dor, oregon.gov/employ,
       oregon.gov/dcbs, paidleave.oregon.gov, wcd.oregon.gov : HTTP 200,
       PDF telecharges et lus en pypdf ; multco.us, portland.gov, trimet.org :
       HTTP 200)
       -----------------------------------------------------------------------
       1. LA METHODE DE RETENUE. Oregon Department of Revenue, « Oregon
          Withholding Tax Formulas, Effective January 1, 2026 » (150-206-436,
          Rev. 12-31-25, https://www.oregon.gov/dor/forms/FormsPubs/
          withholding-tax-formulas_206-436_2026.pdf, p. 5-7). Citations :
            « BASE = wages - federal tax withheld (not to exceed $8,750) -
            standard deduction ($2,910[S]) » (celibataire, moins de 3 allowances) ;
            « BASE = wages - federal tax withheld (not to exceed [PHASE OUT]) -
            standard deduction ($5,820[M]) » (celibataire a 3 allowances ou plus,
            ou marie) ;
            salaire de 50 000 $ ou plus, celibataire : « 38,340 - 125,000 WH = 678
            + [(BASE - 11,400) x 0.0875] - (263 x allowances) » ; « 125,000 WH =
            10,618 + [(BASE - 125,000) x 0.099] - (263 x allowances) » ;
            marie : « 35,430 - 250,000 WH = 1,357 + [(BASE - 22,800) x 0.0875] -
            (263 x allowances) » ; « 250,000 WH = 21,237 + [(BASE - 250,000) x
            0.099] - (263 x allowances) » ;
            page 6 (salaire < 50 000 $), celibataire : « 0 - 4,550 WH = 263 +
            [BASE x 0.0475] - (263 x allowances) » ; « 4,550 - 11,400 WH = 479 +
            [(BASE - 4,550) x 0.0675] - (263 x allowances) » ; « 11,400 - 50,000
            WH = 941 + [(BASE - 11,400) x 0.0875] ... » ; marie : « 9,100 - 22,800
            WH = 695 + [(BASE - 9,100) x 0.0675] ... » ; « 22,800 - 50,000 WH =
            1,620 + [(BASE - 22,800) x 0.0875] ... » ;
            « Other pay periods ... Monthly Divide by 12 ... Every two weeks Divide
            by 26 » ; FAQ 10 : « If the withholding amount is negative, what do I
            use? Zero » ; FAQ 12 : « Is the personal exemption credit subtracted
            before or after the other calculations? After. » ; FAQ 1 : « Does the
            federal withholding amount subtracted include FICA? No. » ; FAQ 6 :
            les versements 401(k) ne font pas partie des « wages ».
          PLAFOND DE L'IMPOT FEDERAL RETRANCHE, par palier de salaire (p. 7) :
            celibataire : « wages >= $50,000 and <$125,000 = $8,750 ; >= $125,000
            and <$130,000 = $7,000 ; >= $130,000 and <$135,000 = $5,250 ;
            >= $135,000 and <$140,000 = $3,500 ; >= $140,000 and <$145,000 =
            $1,750 ; >= $145,000 = $0 » ;
            marie : « >= $50,000 and <$250,000 = $8,750 ; $250,000-$260,000 =
            $7,000 ; ... >= $290,000 = $0 ».
          « If single and wages are greater than $100,000 then allowances = 0. »
          « If married and wages are greater than $200,000 then allowances = 0. »
       2. DEUX POINTS OU LE LIVRET SE CONTREDIT LUI-MEME, ET CE QUI A ETE CHOISI.
          a) LE PLAFOND : le texte de la p. 5 (« can't be more than $8,500 per
             year in 2025 ») et la FAQ 3 disent 8 500 $ (valeur 2025 : le Form
             OR-40 Instructions 2025, Rev. 01-29-26, dit « The 2025 federal tax
             subtraction limit is $8,500 », celui de 2024 « $8,250 »), mais les
             formules des p. 6-7 et la FAQ 11 disent 8 750 $, et les paliers
             d'effacement (5 x 1 750 $) ne tombent juste qu'avec 8 750 $. Le moteur
             prend 8 750 $, valeur 2026. Sans effet sous ~78 800 $ de salaire (celibataire :
             l'impot federal n'atteint 8 500 $ qu'a ce niveau, 8 750 $ vers 79 900 $) ;
             au-dela, 8 750 $ plutot que 8 500 $ retranche 250 $ de plus de la BASE, soit
             21,88 $ de retenue en moins par an a 8,75 %. 75 000 $ n'est pas concerne.
          b) LA CONSTANTE DE LA P. 6 : la formule pour salaire < 50 000 $ ajoute
             263 $ a l'impot (« 263 + [BASE x 0.0475] », « 941 » a 11 400 $,
             « 1,620 » pour les maries), alors que la formule pour salaire >= 50 000 $
             (« 678 », « 1,357 ») est exactement l'impot SANS ce 263 $, et que les
             TABLES IMPRIMEES du meme organisme (150-206-430, Rev. 12-18-25)
             correspondent a l'impot sans le 263 $ : voir 4. Le moteur applique
             l'impot SANS le 263 $ a tout salaire (une seule formule, continue a
             50 000 $), c'est-a-dire 678 $, 216 $ (= 479 - 263), 1 357 $, 432 $
             (= 695 - 263). Effet : sous 50 000 $ de salaire, jusqu'a 263 $ par an de
             moins qu'avec la formule imprimee p. 6 (et son exemple 1 : 941 + ... =
             1 789 $). La page le dit.
       3. LES ALLOWANCES. Form OR-W-4 Instructions 2026 (150-101-402-1, Rev.
          02-17-26, https://www.oregon.gov/dor/forms/FormsPubs/
          form-or-W-4-instr_101-402-1_2026.pdf, p. 7, Worksheet A) : « A1. Enter
          "1" for yourself if no one else can claim you as a dependent » ; « A2. If
          you're married and plan to file a joint return, enter "1" for your
          spouse » ; « A3. Enter the number of dependents ... » ; p. 2 : « The
          employer withholding formula treats all allowances like the personal
          exemption credit on your return. This means that if your wages for the
          whole year would be more than the income limit for the credit on your
          return, the formula won't use the allowances you claim » ; « $100,000
          per year ... if you mark the "Single" box ... $200,000 per year ... if
          you mark the "Married" ... box » ; « If no Form OR-W-4 has been
          submitted ... Eight percent of your wages » (sans formulaire : non
          modelise). MODELISATION : celibataire et chef de famille = 1 allowance
          (A1), marie = 2 (A1 + A2, conjoint sans salaire, meme hypothese que le
          Minnesota et l'Indiana). Credit = 263 $ par allowance. Chef de famille :
          « For employees claiming single or head of household status, use $2,910 »
          (FAQ 2 du livret des formules) : table celibataire. NON MODELISE :
          personnes a charge (A3), Worksheets B et C, deux emplois, « Married, but
          withhold at the higher single rate », montant supplementaire (ligne 3).
       4. VERIFICATION INDEPENDANTE (2026-10-06) : .tooling/test/verif-retenue-or.js
          lit les TABLES IMPRIMEES (Oregon Withholding Tax Tables, 150-206-430,
          Rev. 12-18-25, https://www.oregon.gov/dor/forms/FormsPubs/
          withholding-tax-tables_206-430_2026.pdf : mensuel, deux fois par mois,
          toutes les deux semaines, hebdomadaire, jusqu'a 4 250 $ par mois) et
          refait chaque cellule celibataire a 0, 1 et 2 allowances avec la formule
          ci-dessus et un impot federal calcule a part (Publication 15-T 2026,
          section 5, methode pourcentage pour formulaires W-4 de 2019 ou avant,
          4 300 $ par allowance), au milieu de chaque ligne. Les tables ne couvrent
          que les salaires annuels < ~51 000 $ : la formule >= 50 000 $ n'est donc
          recoupee que par continuite avec la derniere ligne, jamais par une table
          imprimee a 75 000 $. Un livret, deux conventions : voir 2b.
       5. IMPOT TRANSIT D'ETAT (Statewide Transit Tax). Oregon Department of
          Revenue, https://www.oregon.gov/dor/programs/businesses/pages/
          statewide-transit-tax.aspx : « On July 1, 2018, employers began
          withholding the tax (one-tenth of 1 percent or .001) from: Wages of Oregon
          residents (regardless of where the work is performed). Wages of
          nonresidents who perform services in Oregon. » ; « Measure 120 did not
          pass in the May 19, 2026 primary election. Please continue to withhold at
          the rate of one-tenth of 1 percent or .001. » ; « Employees who are not
          subject to regular income tax withholding ... are subject to Statewide
          Transit Tax withholding. » Aucun plafond de salaire cite. (L'Employment
          Department dit, sur sa page « Payroll Taxes », que la hausse de la loi HB
          3991 « has been delayed pending a vote by Oregon voters in November
          2026 » : les deux pages disent de retenir 0,001.)
       6. PAID LEAVE OREGON. Employment Department, « Current Tax and
          Contribution Rates » (https://www.oregon.gov/employ/Businesses/Tax/
          Pages/Current-Tax-Rate.aspx) : « The 2026 Paid Leave contribution rate is
          1% of subject wages up to $184,500 (2026 Social Security taxable maximum
          wage) per employee. » ; paidleave.oregon.gov, « Common questions »
          (https://paidleave.oregon.gov/resources/common-questions.html) :
          « Employees pay 60% of the contribution rate. » ; « The contribution rate
          for 2026 is 1%. » ; « The total contribution rate for 2025 and 2026 has
          been set at 1%, and the maximum wage is based on the social security wage,
          which is $176,100 for 2025 and $184,500 for 2026. » ; « Employers with 25
          or more employees on average pay 40% of the contribution rate. » ;
          « Small employers, with fewer than 25 employees on average, don't have to
          pay the employer portion ... However, they still need to collect and pay
          employee contributions » ; paidleave.oregon.gov, « Calculate your
          contribution » (https://paidleave.oregon.gov/employers/
          contributions-calculator.html) : « Employees pay 60% of the total 1%
          contribution rates. » => 0,6 % du salaire jusqu'a 184 500 $ : 1 107 $
          maximum par an. (« Employers can also choose to pay the employee
          contribution, in full or in part, as a benefit » : non modelise.)
       7. WORKERS' BENEFIT FUND. DCBS (https://www.oregon.gov/DCBS/wbf/Pages/
          index.aspx) : « In 2026, the WBF assessment is 1.8 cents per hour
          worked » ; Workers' Compensation Division, testimony du directeur sur le
          taux 2026 (https://wcd.oregon.gov/laws/Documents/Proposed_rules_and_
          testimony/70-25053-EXHIBIT2-Director-testimony-WBF-assessment-2026.pdf) :
          « Employers and workers each pay half of the assessment. » => 0,9 cent
          par heure et par salarie. ORS 656.506(2), lu sur oregon.public.law le
          2026-10-06 (le site de l'assemblee ne repond pas) : « Every employer shall
          retain from the moneys earned by all employees an amount determined by
          the Director ... for each hour or part of an hour the employee is
          employed ». Le moteur chiffre 0,009 $ x 2 080 h = 18,72 $ par an (temps
          plein) ; la retenue reelle suit les heures.
       8. CHOMAGE. Employment Department, meme page de taux : taux de l'impot
          chomage de l'EMPLOYEUR (« Taxable base tax rate: 2.4% (new employer rate)
          », « The UI taxable wage base for 2026 is $56,700 per employee ») ; la
          page ne decrit aucune retenue sur le salarie : la page du site dit « we
          found no », jamais « Oregon has no ».
       9. TAXES LOCALES, CLASSEES. (a) TriMet : « The transit tax rate is 0.8237%
          of the wages paid by an employer ... » (https://trimet.org/taxinfo/,
          « Updated February 2026 ») et Lane Transit District : « The transit tax is
          imposed directly on the employer » (DOR, https://www.oregon.gov/dor/
          programs/businesses/Pages/Lane-County-Transit-District-Payroll-tax.aspx) :
          impots de l'EMPLOYEUR, aucune retenue. (b) Metro Supportive Housing
          Services (1 %) et Multnomah County Preschool for All (1,5 % au-dessus de
          125 000 $, 3 % au-dessus de 250 000 $ ; celibataire) : portland.gov,
          « Payroll Withholding Tax Requirements » (https://www.portland.gov/
          revenue/personal-tax) : « Metro employers are required to withhold the tax
          through payroll deductions for employees who earn more than $200,000
          annually or for employees who opt into having the tax withheld. » ;
          multco.us (https://www.multco.us/finance/preschool-all-personal-income-tax) :
          « Employers should automatically withhold for employees making over
          $200,000 per year. Employees may elect to opt in or out of withholding ».
          => a 75 000 $, aucune retenue, sauf demande du salarie ; au-dela de
          200 000 $ de salaire, retenue automatique pour les salaries du perimetre :
          NON MODELISE, dit sur la page. Le moteur n'ajoute aucun impot local.
      10. HORS MODELE. Le taux de 8 % (sans formulaire OR-W-4) : « HB 2119 (2019)
          requires employers to withhold income tax at a rate of eight (8) percent
          of employee wages if the employee hasn't provided a withholding statement
          or exception certificate. » ; supplemental wages : « Employers may use a 8
          percent flat rate » (non modelise).
       ----------------------------------------------------------------------- */
    oregon: {
      name: "Oregon",
      abbr: "OR",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 2910,
          marriedJoint: 5820,
          headOfHousehold: 2910
        },
        /* Pour l'affichage et le taux marginal ; le calcul passe par bracketTable. */
        brackets: {
          single:          [[4550, 0.0475], [11400, 0.0675], [125000, 0.0875], [Infinity, 0.099]],
          marriedJoint:    [[9100, 0.0475], [22800, 0.0675], [250000, 0.0875], [Infinity, 0.099]],
          headOfHousehold: [[4550, 0.0475], [11400, 0.0675], [125000, 0.0875], [Infinity, 0.099]]
        },
        /* Les constantes IMPRIMEES (678, 10 618, 1 357, 21 237 ; 216 = 479 - 263 et
           432 = 695 - 263 pour les deux tranches basses, qui ne sont imprimees
           qu'avec le 263 $ de la p. 6). Voir 2b ci-dessus. */
        bracketTable: (() => {
          const celibataire = [
            { upTo: 4550, base: 0, rate: 0.0475, from: 0 },
            { upTo: 11400, base: 216, rate: 0.0675, from: 4550 },
            { upTo: 125000, base: 678, rate: 0.0875, from: 11400 },
            { upTo: null, base: 10618, rate: 0.099, from: 125000 }
          ];
          const marie = [
            { upTo: 9100, base: 0, rate: 0.0475, from: 0 },
            { upTo: 22800, base: 432, rate: 0.0675, from: 9100 },
            { upTo: 250000, base: 1357, rate: 0.0875, from: 22800 },
            { upTo: null, base: 21237, rate: 0.099, from: 250000 }
          ];
          return { single: celibataire, marriedJoint: marie, headOfHousehold: celibataire };
        })(),
        /* L'impot federal retenu, retranche dans la limite d'un plafond qui depend
           du SALAIRE : [salaire strictement inferieur a, plafond]. */
        federalTaxSubtraction: (() => {
          const celibataire = [[125000, 8750], [130000, 7000], [135000, 5250], [140000, 3500], [145000, 1750], [Infinity, 0]];
          const marie = [[250000, 8750], [260000, 7000], [270000, 5250], [280000, 3500], [290000, 1750], [Infinity, 0]];
          return { capByWages: { single: celibataire, marriedJoint: marie, headOfHousehold: celibataire } };
        })(),
        /* Form OR-W-4 : 1 allowance (soi-meme), 2 pour un couple dont le conjoint
           ne travaille pas ; 263 $ de credit chacune ; plus aucune au-dela du
           salaire indique. */
        withholdingAllowances: {
          perFiler: { single: 1, marriedJoint: 2, headOfHousehold: 1 },
          credit: 263,
          noneAbove: { single: 100000, marriedJoint: 200000, headOfHousehold: 100000 }
        }
      },
      employeePrograms: [
        { label: "OR statewide transit tax (0.1%)", rate: 0.001 },
        { label: "Paid Leave Oregon (0.6%)", rate: 0.006, wageCap: 184500 },
        { label: "OR Workers' Benefit Fund (0.9 cent per hour)", perHour: 0.009 }
      ]
    },

    /* -----------------------------------------------------------------------
       SOUTH DAKOTA — ajoute 2026-10-06, 34e Etat, le 9e sans impot sur les
       salaires (apres Texas, Floride, Nevada, Tennessee, Washington, Alaska,
       Wyoming, New Hampshire). CSV SEMrush du 01/09 : "south dakota paycheck
       calculator" KD 11, CPC 1,79 $ (voir plus haut, entree Mississippi).
       SERP (WebSearch du 2026-10-06, une seule requete, pas de controle de
       geo) : QuickBooks en tete, le reste = clones/spam de domaines tiers
       (cvs.pantherdb.org, voip.puri.sm...) — porte plus ouverte que les
       Etats precedents ; mesure partielle, a refaire en GSC.

       Sources lues le 2026-10-06, toutes officielles (SD DOR, SD DLR) :

       1. AUCUN IMPOT D'ETAT SUR LE REVENU. South Dakota Department of
          Revenue, page « Individuals > Taxes »
          (https://dor.sd.gov/individuals/taxes/, HTTP 200), verbatim :
            "South Dakota is one of seven states that does not impose a
             state income tax."
          (Le « seven » est le decompte du DOR ; il ne recoupe pas le notre
          — nous comptons huit autres Etats — donc la page du site ne
          reprend PAS ce nombre.) Formulaire de retenue d'Etat : aucun
          trouve sur dor.sd.gov (liste des formulaires hebergee sur
          seamlessdocs.com, NON parcourue : on ne l'affirme pas sur la page).

       2. TAXES LOCALES. DOR, page « Municipal Tax »
          (https://dor.sd.gov/businesses/taxes/municipal-tax/, HTTP 200),
          verbatim : "The South Dakota Department of Revenue is the
          administrative and enforcement agency for municipal sales or use
          tax, and gross receipts tax. SDCL 10-52 South Dakota law allows
          municipalities to impose a municipal sales or use tax, and gross
          receipts tax." Aucun impot local sur les salaires n'y figure.
          ⚠️ SDCL 10-52-1 definit le « non-ad valorem tax » municipal comme
          « any tax other than an ad valorem real property tax » : il n'y a
          donc PAS d'interdiction expresse d'un impot local sur le revenu
          dans ce chapitre (contrairement au Wyoming, § 39-12-101), et la
          Constitution (art. XI, § 2) autorise l'impot sur le revenu pour
          l'Etat. La page dit donc « we found none », JAMAIS « the law bars
          it ». Pas de source « loi » pour une preemption : on ne l'invente pas.

       3. ASSURANCE CHOMAGE (« Reemployment Assistance », RA) — A LA CHARGE
          DE L'EMPLOYEUR. SD Department of Labor and Regulation :
            a) https://dlr.sd.gov/ra/businesses/default.aspx (HTTP 200) :
               "The wage base for calendar year 2026 remains at $15,000."
            b) https://dlr.sd.gov/ra/businesses/faq.aspx (HTTP 200) :
               "No administrative fee may be credited to the employer's
               experience-rating account or deducted in whole or in part by
               any employer from the wages of individuals in its employ."
               (frais administratifs de 0,08 % en 2026 ; tableau des
               nouveaux employeurs : 1,20 % non-construction / 6,00 %
               construction en annee 1.)
            c) Employer's Handbook (https://dlr.sd.gov/ra/businesses/
               documents/rahandbookforemployers.pdf, PDF 25 pages, lu) :
               "South Dakota's Reemployment Assistance (RA) program
               (formerly known as Unemployment Insurance) is financed by
               employers through payroll taxes."
          => aucune retenue salariale : pas d'entree employeePrograms.

       4. PAS DE PROGRAMME SALARIE D'ETAT TROUVE (PFML, SDI, etc.). Rien
          dans dor.sd.gov ni dlr.sd.gov ; WebSearch du 2026-10-06 (tiers,
          recoupement seulement) : pas de congé payé d'Etat finance par les
          salaries pour le secteur prive. NEGATIF NON PROUVABLE : la page dit
          « we found no », jamais « South Dakota has no ».
       ----------------------------------------------------------------------- */
    "south-dakota": {
      name: "South Dakota",
      abbr: "SD",
      incomeTax: { hasIncomeTax: false }
    },

    /* =======================================================================
       MARYLAND  -  lu le 2026-10-06 (marylandcomptroller.gov, paidleave.maryland.gov,
       labor.maryland.gov, dls.maryland.gov : HTTP 200)
       35e Etat. Reporte depuis le 17/09 (impot local a 24 juridictions) ; depuis,
       le moteur a gagne countyTax (Indiana) et deductionByIncome (Ohio).
       SERP (WebSearch du 2026-10-06, UNE requete, sans geo) : joinotto.com,
       QuickBooks, puis des clones/spam de domaines tiers ; mesure partielle, a
       refaire en GSC.
       -----------------------------------------------------------------------
       1. LA METHODE DE RETENUE. Comptroller of Maryland, « Maryland Employer
          Withholding Guide », « This guide is effective January 2026 and includes
          local income tax rates », « Revised December 2025 » (PDF,
          https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/instructions/withholding/2026/withholding-guide.pdf,
          telecharge et lu en pdftotext le 2026-10-06). Citations :
            « For the purpose of the percentage method calculation the Standard
            Deduction is $3,400. »
            « 1. Subtract an allowance for Standard Deduction from the employee's
            wages. 2. Multiply the amount of one withholding exemption for the
            payroll period by the number of exemptions claimed on the employee's
            Form MW507. 3. Subtract the amount determined in Step 2 from the
            employee's wages. 4. Apply the appropriate percentage rate table to
            the resulting figure to determine the amount of withholding, based on
            the employee's county of residence. »
            Tables (periode « Annually ») : « Amount of one exemption $ 3,200.00 »,
            « Standard Deduction* $ 3,400.00 ».
            « Maryland law provides that the Comptroller develop withholding tax
            schedules to approximate the tax on wages, without considering the tax
            rates in effect that are less than 4.75%. »
            « The SINGLE rate is used by single employees; employees who are
            dependents on another person's tax return, or employees who are
            Married planning to file separately. The JOINT rate is used by Married
            taxpayers who plan to file joint returns, employees who qualify for
            Head of Household status on their tax return, or for employees who
            qualify as Widow or Widower with a dependent child. »
            « DO NOT WITHHOLD ON GROSS WAGES LESS THAN $5,000.00 » (tables annuelles).
          => la retenue ignore les taux d'Etat de 2 %, 3 % et 4 % (sur les 3 000
          premiers dollars imposables) : 4,75 % des le premier dollar. Les tranches
          ensuite (colonne « Annually », table 3.20 % : « 0 - 100,000 7.95% »,
          « 100,000 - 125,000 7,950.00 plus 8.20% », 8,45 %, 8,70 %, 8,95 %, 9,45 %,
          9,70 % ; marie / chef de famille : 150 000, 175 000, 225 000, 300 000,
          600 000, 1 200 000) = 4,75 / 5,00 / 5,25 / 5,50 / 5,75 / 6,25 / 6,50 %
          d'Etat + 3,20 % local, donc des tranches d'Etat ordinaires. Memorandum
          « 2026 Maryland State and Local Income Tax Withholding Information »
          (Central Payroll Bureau, 4 fevrier 2026,
          https://www.marylandcomptroller.gov/content/dam/mdcomp/md/state-payroll/memos/2026/2026-maryland-state-and-local-withholding-information.pdf) :
          meme bareme d'Etat. .tooling/test/verif-retenue-md.js recoupe notre moteur
          contre les tables annuelles imprimees des DIX taux locaux, aux deux statuts.
       2. LES EXEMPTIONS (Form MW507, COM/RAD-036 07/25, millesime 2026,
          https://www.marylandcomptroller.gov/content/dam/mdcomp/tax/forms/2026/mw507.pdf,
          lu le 2026-10-06). Citations :
            « Enter on line 1 below, the number of personal exemptions you will
            claim on your tax return. However, ... if your adjusted gross income
            will be more than $100,000 if you are filing single or married filing
            separately ($150,000, if you are filing jointly or as head of
            household), you must complete the Personal Exemption Worksheet on page 2. »
            « Generally the value of your exemption will be $3,200; however, if
            your federal adjusted gross income is expected to be over $100,000,
            the value of your exemption may be reduced. »
            « f. Divide the amount on line e by $3,200. Drop any fraction. Do not
            round up. This is the maximum number of exemptions you may claim for
            withholding tax purposes. »
            Table : single / married filing separately : 3 200 $ jusqu'a 100 000 $ ;
            1 600 $ de 100 000 a 125 000 $ ; 800 $ de 125 000 a 150 000 $ ; 0 $
            au-dela de 150 000 $ ; joint / chef de famille / veuf : 3 200 $ jusqu'a
            150 000 $ ; 1 600 $ jusqu'a 175 000 $ ; 800 $ jusqu'a 200 000 $ ; 0 $
            au-dela.
          => nombre MAXIMUM d'exemptions = partie entiere de (exemptions x valeur) /
          3 200 : celibataire 1 jusqu'a 100 000 $ puis 0 ; joint (2 exemptions)
          2 jusqu'a 150 000 $, 1 jusqu'a 175 000 $, 0 au-dela ; chef de famille
          (1 exemption, aucune personne a charge) 1 jusqu'a 150 000 $ puis 0.
          Le Guide : « If an employee fails to furnish a certificate, the employer
          is required to withhold the tax as if the employee had claimed one
          withholding exemption. » La base de ces seuils est le revenu brut ajuste
          federal ATTENDU ; le moteur lit le salaire apres 401(k), faute de mieux.
          deductionByIncome = standard 3 400 $ + exemptions x 3 200 $, par palier.
       3. L'IMPOT LOCAL. Le Guide : « For employees who are residents of
          Maryland, use the rate corresponding to the area where the employee
          lives. Since each county sets its local income tax rate, there is the
          possibility of having 24 different local income tax rates. We have
          calculated 10 local income tax rates. Use the rate that equals or
          slightly exceeds the actual local income tax rate to ensure that
          sufficient tax is withheld. » Les dix tables : 2,25 / 2,40 / 2,65 /
          2,75 / 2,85 / 3,00 / 3,05 / 3,10 / 3,20 / 3,30 %. Meme base que l'Etat
          (revenu imposable de la formule), donc countyTax du moteur.
          TAUX REELS 2026 par juridiction : memorandum du 4 fevrier 2026,
          « Attachment 1, Local Income Tax Withholding Rates for 2026 » (taux
          lus dans le PDF avec pdftotext -raw ; ils recoupent la colonne CY 2026
          de « Local Income Tax Rates in Maryland », Department of Legislative
          Services, https://dls.maryland.gov/pubs/prod/NoPblTabPDF/2026CountyLocalTaxRates.pdf,
          source « Office of the Comptroller; Department of Legislative
          Services »). Le memorandum dit aussi : « The county of residence, which
          determines the rate of the local withholding portion, is the county
          submitted on Form MW507. »
          LE MOTEUR RETIENT LE TAUX DE LA TABLE (le premier >= taux reel, regle du
          Guide), pas le taux reel : Carroll et Charles 3,03 -> 3,05 ; Cecil 2,74 ->
          2,75 ; Harford 3,06 -> 3,10 ; Washington 2,95 -> 3,00. Le taux reel est
          garde dans « actual » pour la page. Les autres juridictions simples
          tombent pile sur une table.
          ANNE ARUNDEL ET FREDERICK ont un taux local PROGRESSIF (memorandum et
          Guide) : AA, celibataire 2,70 % jusqu'a 50 000 $, 2,94 % jusqu'a 400 000 $,
          3,20 % au-dela ; joint / chef de famille : 75 000 $ et 480 000 $.
          Frederick, celibataire : 2,25 % jusqu'a 25 000 $, 2,75 % jusqu'a 50 000 $,
          2,96 % jusqu'a 150 000 $, 3,20 % au-dela ; joint : 25 000 $, 100 000 $,
          250 000 $. LE GUIDE NE DIT PAS quelle des dix tables s'applique a ces deux
          comtes : CHOIX DE MODELISATION, DIT SUR LA PAGE, on applique la table >=
          au taux du palier du revenu imposable (2,70 -> 2,75 ; 2,94 / 2,96 -> 3,00 ;
          3,20 -> 3,20), a tout le revenu imposable, comme les autres tables.
          Choix par defaut, DIT sur la page : Montgomery (3,20 %, le comte le plus
          peuple de l'Etat, et 3,20 % est aussi le taux de la majorite des
          juridictions, dont Baltimore City et Baltimore County). Un selecteur donne
          les 23 autres. Baltimore City n'est pas un comte mais se retient comme un
          comte (county code 04 du memorandum) : city:true dans le moteur,
          l'etiquette ne dit pas « County ».
       4. ASSURANCE FAMILIALE ET MEDICALE (FAMLI) : AUCUNE COTISATION EN 2026.
          Maryland Department of Labor, https://paidleave.maryland.gov/employees
          (lu le 2026-10-06), verbatim : « The total rate is 0.9% of your wages up
          to the Social Security cap- you pay up to half of that (0.45%), and your
          employer pays the rest. Starting January 2027, your employer will deduct
          your share from each paycheck, similar to Social Security. » Et la fiche
          https://paidleave.maryland.gov/files/understand-famli.pdf : « January 1,
          2027: Employers begin withholding from employees' pay. » ... « January
          1, 2028: Benefits begin. » => rien a retenir en 2026 : pas de paidLeave
          ni d'employeePrograms. Le communique « Proposes Extending Implementation
          Timeline » de la page d'accueil du programme (labor.maryland.gov, 14 fevrier
          2025, lu le 06/10/2026) propose exactement ces dates : « payroll deductions
          would begin January 1, 2027 and benefits would become available on January
          1, 2028 ». Les pages lues le 06/10/2026 (employes, employeurs, fiche) les
          donnent toutes ; la page du site les dit avec cette date de lecture.
       5. ASSURANCE CHOMAGE. Maryland Department of Labor, « Tax Rate »
          (https://www.labor.maryland.gov/unemployment-insurance/employer-agent/tax-rate.shtml,
          HTTP 200, lu le 2026-10-06) : « Most businesses are considered
          contributory employers and pay quarterly unemployment taxes based on
          benefit charges and taxable wages. » Aucune retenue salariale decrite :
          pas d'entree employeePrograms. Le montant de la base salariale (8 500 $ sur
          cette page) n'est PAS repris sur le site : une loi de 2025 releve la base
          et nous n'avons pas lu le montant 2026. NEGATIF NON PROUVABLE : la page dit
          « we found no ».
       6. PAS D'ASSURANCE INVALIDITE D'ETAT (SDI) TROUVEE : aucun document lu (Guide,
          memorandum, MW507, DOL) n'en decrit une ; la page dit « we found no »,
          jamais « Maryland has no ».
       7. NON MODELISE : personnes a charge, 65 ans / aveugle (1 000 $), deductions
          detaillees excedant le standard, retenue supplementaire (ligne 2 du
          MW507), exemption de reciprocite (DC, Virginie, Virginie-Occidentale,
          Pennsylvanie pour l'Etat), non-residents (taux de 7,0 %, memorandum), les
          residents qui travaillent au Delaware (tables propres du Guide), primes
          (« 6.50% » et le taux local le plus haut du comte).
       ----------------------------------------------------------------------- */
    maryland: {
      name: "Maryland",
      abbr: "MD",
      incomeTax: {
        hasIncomeTax: true,
        /* Montant du Guide ; le calcul passe par deductionByIncome (standard + exemptions). */
        standardDeduction: {
          single: 3400,
          marriedJoint: 3400,
          headOfHousehold: 3400
        },
        /* 3 400 $ + (exemptions permises par le MW507 x 3 200 $), par palier de revenu
           brut ajuste (voir 2). */
        deductionByIncome: [
          { upTo: 100000, amounts: { single: 6600, marriedJoint: 9800, headOfHousehold: 6600 } },
          { upTo: 150000, amounts: { single: 3400, marriedJoint: 9800, headOfHousehold: 6600 } },
          { upTo: 175000, amounts: { single: 3400, marriedJoint: 6600, headOfHousehold: 3400 } },
          { upTo: null,   amounts: { single: 3400, marriedJoint: 3400, headOfHousehold: 3400 } }
        ],
        /* Memorandum du 04/02/2026 et tables du Guide : 4,75 % des le premier dollar
           (« without considering the tax rates ... less than 4.75% »). Chef de famille =
           taux « JOINT ». */
        brackets: {
          single:          [[100000, 0.0475], [125000, 0.05], [150000, 0.0525], [250000, 0.055], [500000, 0.0575], [1000000, 0.0625], [Infinity, 0.065]],
          marriedJoint:    [[150000, 0.0475], [175000, 0.05], [225000, 0.0525], [300000, 0.055], [600000, 0.0575], [1200000, 0.0625], [Infinity, 0.065]],
          headOfHousehold: [[150000, 0.0475], [175000, 0.05], [225000, 0.0525], [300000, 0.055], [600000, 0.0575], [1200000, 0.0625], [Infinity, 0.065]]
        },
        /* Guide : « DO NOT WITHHOLD ON GROSS WAGES LESS THAN $5,000.00 ». */
        noWithholdingBelow: 5000,
        /* cle -> [nom, taux de la TABLE de retenue, options]. options.actual = taux reel
           2026 (memorandum, Attachment 1) ; options.city = Baltimore City ;
           options.graduated = taux de table par palier du revenu imposable, par statut
           (Anne Arundel, Frederick) ; options.actualSchedule = le bareme progressif reel. */
        countyTax: {
          defaultCounty: "montgomery",
          rates: {
            "allegany": ["Allegany", 0.032, { actual: 0.032 }],
            "anne-arundel": ["Anne Arundel", 0.03, {
              graduated: {
                single:          [[50000, 0.0275], [400000, 0.03], [null, 0.032]],
                marriedJoint:    [[75000, 0.0275], [480000, 0.03], [null, 0.032]],
                headOfHousehold: [[75000, 0.0275], [480000, 0.03], [null, 0.032]]
              },
              actualSchedule: {
                single:          [[50000, 0.027], [400000, 0.0294], [null, 0.032]],
                marriedJoint:    [[75000, 0.027], [480000, 0.0294], [null, 0.032]],
                headOfHousehold: [[75000, 0.027], [480000, 0.0294], [null, 0.032]]
              } }],
            "baltimore": ["Baltimore", 0.032, { actual: 0.032 }],
            "baltimore-city": ["Baltimore City", 0.032, { actual: 0.032, city: true }],
            "calvert": ["Calvert", 0.032, { actual: 0.032 }],
            "caroline": ["Caroline", 0.032, { actual: 0.032 }],
            "carroll": ["Carroll", 0.0305, { actual: 0.0303 }],
            "cecil": ["Cecil", 0.0275, { actual: 0.0274 }],
            "charles": ["Charles", 0.0305, { actual: 0.0303 }],
            "dorchester": ["Dorchester", 0.033, { actual: 0.033 }],
            "frederick": ["Frederick", 0.03, {
              graduated: {
                single:          [[25000, 0.0225], [50000, 0.0275], [150000, 0.03], [null, 0.032]],
                marriedJoint:    [[25000, 0.0225], [100000, 0.0275], [250000, 0.03], [null, 0.032]],
                headOfHousehold: [[25000, 0.0225], [100000, 0.0275], [250000, 0.03], [null, 0.032]]
              },
              actualSchedule: {
                single:          [[25000, 0.0225], [50000, 0.0275], [150000, 0.0296], [null, 0.032]],
                marriedJoint:    [[25000, 0.0225], [100000, 0.0275], [250000, 0.0296], [null, 0.032]],
                headOfHousehold: [[25000, 0.0225], [100000, 0.0275], [250000, 0.0296], [null, 0.032]]
              } }],
            "garrett": ["Garrett", 0.0265, { actual: 0.0265 }],
            "harford": ["Harford", 0.031, { actual: 0.0306 }],
            "howard": ["Howard", 0.032, { actual: 0.032 }],
            "kent": ["Kent", 0.033, { actual: 0.033 }],
            "montgomery": ["Montgomery", 0.032, { actual: 0.032 }],
            "prince-georges": ["Prince George's", 0.032, { actual: 0.032 }],
            "queen-annes": ["Queen Anne's", 0.032, { actual: 0.032 }],
            "st-marys": ["St. Mary's", 0.032, { actual: 0.032 }],
            "somerset": ["Somerset", 0.032, { actual: 0.032 }],
            "talbot": ["Talbot", 0.024, { actual: 0.024 }],
            "washington": ["Washington", 0.03, { actual: 0.0295 }],
            "wicomico": ["Wicomico", 0.032, { actual: 0.032 }],
            "worcester": ["Worcester", 0.0225, { actual: 0.0225 }]
          }
        }
      }
    },

    /* =======================================================================
       ALABAMA  -  lu le 2026-10-06 (revenue.alabama.gov, workforce.alabama.gov,
       birminghamal.gov : HTTP 200 ; labor.alabama.gov repond 403 « WAF Policy
       Block » a curl ET a un navigateur Chrome pilote : non lu, non cite)
       36e Etat. Moteur : AUCUN mecanisme nouveau. deductionByIncome (Ohio) pour la
       deduction standard en escalier, personalExemption (Wisconsin), federalTaxSubtraction
       (Oregon, sans plafond), brackets par statut.
       SERP : non mesuree en geo US (a faire en GSC).
       -----------------------------------------------------------------------
       1. LA FORMULE DE RETENUE. Alabama Department of Revenue, « Withholding Tax
          Tables and Instructions for Employers and Withholding Agents », « REVISED
          January 2026 » (PDF 84 p.,
          https://www.revenue.alabama.gov/wp-content/uploads/2026/01/whbooklet_0126.pdf,
          telecharge et lu en pdftotext le 2026-10-06 ; lien depuis
          https://www.revenue.alabama.gov/individual-corporate/withholding-tax-2/).
          « Formula For Computing Alabama Withholding Tax », p. 7, verbatim :
            « 1. Multiply employees gross wages for current payroll period by number
            of such payroll periods in a year to obtain Gross Income (GI) »
            « 2. Deduct: A. Standard Deduction ... B. Employees annual Federal
            withholding tax. Actual amount for this payroll period multiplied by
            number of such payroll periods in a year ... C. Personal Exemption:
            None if employee claims "0" exemption; $1,500 if employee claims "S" or
            "MS"; $3,000 if employee claims "M" or "H" ... D. Dependents: Multiply
            number of dependents other than spouse by the following: $1,000 if gross
            income less than or equal to $50,000; $500 if gross income greater than
            $50,000 but less than or equal to $100,000; $300 if gross income greater
            than $100,000 »
            « 4. Taxable Amount (subtract Line 3 from Line 1) »
            « 5. Compute tax on the amount on Line 4 as follows: Employee claims "0",
            "S", "H" or "MS" exemption : 1st $ 500 2% / Next $2,500 4% / Over $3,000
            5% ; Employee claims "M" exemption : 1st $1,000 2% / Next $5,000 4% /
            Over $6,000 5% »
          => l'IMPOT FEDERAL RETENU est retranche de la base de l'Etat, SANS plafond
          (federalTaxSubtraction avec un plafond infini), comme en Oregon. Le moteur
          du site chiffre le federal par l'IRS Pub. 15-T ; le livret dit « actual
          amount » : ecart dit sur la page.
       2. LA DEDUCTION STANDARD, EN ESCALIER (p. 7-8, « Schedule of Standard Deduction
          Amounts »). Celibataire / « 0 » / « S » : « GI of $25,999 or less deduct
          $3,000 ; GI greater than $25,999 but less than $35,500 deduct $3,000 less $25
          for each $500 increment or part thereof of GI above $25,999 ; GI of $35,500 or
          more deduct $2,500 ». Marie (« M ») : 8 500 $, moins 175 $ par palier de
          500 $, plancher 5 000 $ (« $35,500 or more deduct $5,000 »). Chef de famille
          (« H ») : 5 200 $, moins 135 $ par palier de 500 $, plancher 2 500 $. Les
          trois baremes tombent sur 19 paliers de 500 $ entre 25 999 $ et 35 499 $ :
          deductionByIncome les produit, et .tooling/test/verif-retenue-al.js les
          recoupe contre le tableau imprime (p. 8) ET contre les ~20 000 cellules des
          tables de retenue.
       3. LES EXEMPTIONS, Form A-4 (REV. 4/2025, la version publiee sur la page
          Withholding Tax du DOR le 2026-10-06,
          https://revenue.alabama.gov/wp-content/uploads/2025/04/A4_0425.pdf), verbatim :
            « If you are SINGLE or MARRIED FILING SEPARATELY, a $1,500 personal
            exemption is allowed. »
            « If you are MARRIED or SINGLE CLAIMING HEAD OF FAMILY, a $3,000 personal
            exemption is allowed. »
          => « single » = « S » (1 500 $), « marriedJoint » = « M » (3 000 $),
          « headOfHousehold » = « H » (3 000 $), sans personne a charge. Le choix « 0 »
          (aucune exemption, retenue maximale) n'est pas modelise.
       4. TAUX DE PRIME. Booklet p. 3 : « Employers may withhold state income tax
          from bonuses and supplemental wage payments at the rate of 5%. » (non modelise).
       4b. Booklet p. 3, verbatim : « The formula should be used by employers who are computing
          withholding tax using a computer program. » ; « NOTE: ... if a married employee
          claims his own personal exemption, "S," then the spouse can only claim their own
          personal exemption or claim "0." However, ... If he claims "M," he is claiming both
          personal exemptions and his spouse must claim "0." » (p. 3, lu le 2026-10-06).
       5. TAXES LOCALES. Booklet p. 2, verbatim : « State unemployment tax and local
          occupational taxes are not administered by the Department of Revenue. ...
          To obtain information concerning local occupational tax, you must contact the
          city or county which is administering the tax. » La ville de Birmingham dit
          administrer une « Occupational Tax » (page Tax and License Division,
          https://www.birminghamal.gov/government/city-departments/finance/tax-license-division,
          HTTP 200) mais AUCUN taux n'est lu sur une page officielle : le site ne chiffre
          aucune taxe d'occupation (ni « 1 % » de Birmingham, lu seulement dans des sources
          tierces). Page : « we found », jamais « Alabama has no ».
       6. ASSURANCE CHOMAGE. Alabama Department of Workforce, FAQ employeurs
          (https://workforce.alabama.gov/employers/faq/, HTTP 200), verbatim : « The
          employer is taxed on the first $8,000 paid by the employer to the worker
          during the calendar year. » et « Employers newly liable under the Alabama UC
          law pay tax at the rate of 2.70% on the first $8,000 of wages for each
          employee. » Aucune retenue sur le salaire decrite : pas d'entree
          employeePrograms. NEGATIF NON PROUVABLE : « we found no ».
       7. PAS D'ASSURANCE INVALIDITE NI DE CONGE PAYE D'ETAT TROUVE (SDI, PFML) : ni le
          DOR ni le Department of Workforce n'en decrit un dans les pages lues ;
          « we found no », jamais « Alabama has no ».
       8. NON MODELISE : personnes a charge (1 000 / 500 / 300 $ chacune), statut
          « MS » (marie, declaration separee), « 0 », retenue supplementaire (ligne 5
          du A-4), deduction des heures supplementaires (Act 2026-604 : « the lesser of
          the actual overtime premium or a maximum annual amount of $1,000 per taxpayer »,
          2026-2028, sur la DECLARATION ; la page du DOR ne dit rien de la retenue),
          indemnite de licenciement jusqu'a 50 000 $ (sur accord du DOR), regle des 30
          jours des non-residents (Act 2025-334), 401(k) : modelise comme dans les autres
          Etats (le livret exclut l'article 401(k) du salaire retenu, p. 2).
       ----------------------------------------------------------------------- */
    alabama: {
      name: "Alabama",
      abbr: "AL",
      incomeTax: {
        hasIncomeTax: true,
        /* Montants du haut du bareme (GI <= 25 999 $) ; le calcul passe par deductionByIncome. */
        standardDeduction: {
          single: 3000,
          marriedJoint: 8500,
          headOfHousehold: 5200
        },
        /* L'escalier du livret : [montant a 25 999 $ et moins, perte par palier de 500 $,
           plancher a 35 500 $ et plus]. 19 paliers entre 25 999 $ et 35 499 $. */
        deductionByIncome: (() => {
          const bareme = { single: [3000, 25, 2500], marriedJoint: [8500, 175, 5000], headOfHousehold: [5200, 135, 2500] };
          const montants = k => Object.fromEntries(Object.entries(bareme).map(([s, [haut, pente, bas]]) =>
            [s, k === null ? bas : haut - pente * k]));
          const paliers = [{ upTo: 25999, amounts: montants(0) }];
          for (let k = 1; k <= 19; k++) paliers.push({ upTo: 25999 + 500 * k, amounts: montants(k) });
          paliers.push({ upTo: null, amounts: montants(null) });
          return paliers;
        })(),
        /* « C. Personal Exemption » : S = 1 500 $, M et H = 3 000 $ (Form A-4). */
        personalExemption: {
          single: 1500,
          marriedJoint: 3000,
          headOfHousehold: 3000
        },
        /* « 1st $ 500 2% ; Next $2,500 4% ; Over $3,000 5% » (« 0 », « S », « H », « MS ») ;
           « 1st $1,000 2% ; Next $5,000 4% ; Over $6,000 5% » (« M »). */
        brackets: {
          single:          [[500, 0.02], [3000, 0.04], [Infinity, 0.05]],
          marriedJoint:    [[1000, 0.02], [6000, 0.04], [Infinity, 0.05]],
          headOfHousehold: [[500, 0.02], [3000, 0.04], [Infinity, 0.05]]
        },
        /* « B. Employees annual Federal withholding tax. Actual amount » : retranche en
           entier, sans plafond. */
        federalTaxSubtraction: {
          capByWages: {
            single:          [[Infinity, Infinity]],
            marriedJoint:    [[Infinity, Infinity]],
            headOfHousehold: [[Infinity, Infinity]]
          }
        }
      }
    },

    /* =======================================================================
       OKLAHOMA  -  lu le 2026-10-06 (oklahoma.gov/tax, oklahoma.gov/oesc : HTTP 200
       dans un Chromium reel ; les PDF repondent 200 a curl)
       37e Etat. Aucun mecanisme moteur nouveau : tranches avec une premiere
       tranche a 0 % + personalExemption par statut (comme le Wisconsin).
       -----------------------------------------------------------------------
       1. LA FORMULE DE RETENUE. Oklahoma Tax Commission, « 2026 Oklahoma Income
          Tax Withholding Tables », Packet OW-2, « Revised 11-2025 », « Effective
          Date: January 1, 2026 » (PDF,
          https://oklahoma.gov/content/dam/ok/en/tax/documents/resources/publications/businesses/withholding-tables/WHTables-2026.pdf,
          telecharge et lu en pdftotext le 2026-10-06). Citations :
            « The percentage rate tables are based on the net wage amount. To
            compute the net amount of the payment, you must first calculate the
            employee's/payee's withholding allowance amount and deduct it from the
            gross wage or payment for the period before using the percentage rate
            tables. The number of withholding allowances claimed on OTC Form
            OK-W-4 must be used. »
            « An individual's withholding allowance amount is the Oklahoma
            individual income tax personal exemption amount of $1,000.00 divided
            by the number of payroll periods in the calendar year. »
            Table 7 : ANNUAL Payroll Period, « A. SINGLE PERSON » (apres
            deduction des allowances) :
              « $0 $10,100 $ 0.00 »
              « $10,100 $11,250 $ 0.00 +(2.50% of the excess over $10,100) »
              « $11,250 $13,550 $ 28.75 +(3.50% of the excess over $11,250) »
              « $13,550 and above $109.25 +(4.50% of the excess over $13,550) »
            « B. MARRIED PERSON » : « $0 $20,200 $ 0.00 », « $20,200 $22,500 $ 0.00
            +(2.50% of the excess over $20,200) », « $22,500 $27,100 $ 57.50
            +(3.50% of the excess over $22,500) », « $27,100 and above $218.50
            +(4.50% of the excess over $27,100) ».
          => PAS de deduction standard dans la formule : la premiere tranche a
          0 % la contient. 10 100 $ = 3 750 $ (tranche a 0 % de la loi) + 6 350 $
          (deduction standard celibataire) ; 20 200 $ = 7 500 $ + 12 700 $. Les
          taux de la loi 2026 (HB 2764, 68 O.S. 2355, effective 1er novembre 2025) :
          Oklahoma Tax Commission, « 2025 Tax Legislation Summary » (PDF,
          https://oklahoma.gov/content/dam/ok/en/tax/documents/resources/publications/legislation/2025LegislativeUpdate.pdf,
          lu le 2026-10-06) : « Individual income tax rate reduction, effective
          for tax year 2026 and subsequent tax years. (68 O.S. 2355) », tranches
          « 0 $3,750 $0.00 0.0% », « $3,751 $4,900 $0.00 2.5% $3,750 », « $4,901
          $7,200 $28.75 3.5% $4,900 », « $7,201 and above $109.25 4.5% $7,200 »
          (celibataire) ; 7 500 / 9 800 / 14 400 et « $57.50 », « $218.50 » (marie,
          chef de famille, conjoint survivant). Le meme document : « individual
          income tax rates can be reduced by 0.25% across all brackets when certain
          revenue conditions are met. The State Board of Equalization evaluates
          this each December and makes final certification in February. (62 O.S.
          34.103) ». BAISSE DECLENCHEE PAR LE BOARD OF EQUALIZATION : le
          Revenue Impact Statement de la Legislature sur HB 2764 (version CS, 19/05/2025,
          https://www.oklegislature.gov/cf_pdf/2025-26%20SUPPORT%20DOCUMENTS/impact%20statements/fiscal/Senate/HB2764%20CS%20FI.PDF,
          lu le 2026-10-06) : « The initial tax year a "triggered" rate cut could be
          enacted is tax year 2028. » et « In the December 2026 meeting, the State Board
          of Equalization (BOE) would be required to make a preliminary certification »
          => aucune baisse declenchee ne peut toucher 2026. LIMITE : c'est la note de
          la version CS, pas le texte promulgue ; l'OW-2 de novembre 2025 reste la seule
          table 2026 de la page des publications de l'agence (lue le 2026-10-06 : 2022 a
          2026 listees). A relire en janvier 2027.
          LE MOTEUR : brackets = [[10100, 0], [11250, 0.025], [13550, 0.035],
          [Infinity, 0.045]] (celibataire) ; [[20200, 0], [22500, 0.025], [27100,
          0.035], [Infinity, 0.045]] (marie). Les montants de base imprimes (28,75 ;
          109,25 ; 57,50 ; 218,50) sont exactement la somme des tranches :
          0,025 x 1 150 = 28,75 ; + 0,035 x 2 300 = 109,25 ; 0,025 x 2 300 = 57,50 ;
          + 0,035 x 4 600 = 218,50. .tooling/test/verif-retenue-ok.js le recoupe.
       2. LES ALLOWANCES (Form OK-W-4, Revised 3-2021, lue le 2026-10-06,
          https://oklahoma.gov/content/dam/ok/en/tax/documents/forms/businesses/general/OK-W-4.pdf).
          Citations : « 1. Allowance For Yourself: Enter 1 for yourself », « 2.
          Allowance For Your Spouse: Does your spouse work? Yes No If Yes, enter 0.
          If no, enter 1 for your spouse », « 3. Allowance For Dependents ». Chaque
          allowance = 1 000 $ par an (OW-2). => celibataire 1 000 $ ; marie dont
          le conjoint ne travaille pas 2 000 $ (choix de modelisation, comme les
          2 exemptions du Maryland : une seule paie dans le foyer). Chef de famille :
          l'OK-W-4 n'offre que Single / Married / « Married, but withhold at higher
          Single rate », le OW-2 n'a que deux tables : le moteur applique la table
          « Single » et 1 allowance (choix de modelisation, DIT sur la page).
          « If a taxpayer has elected the option of "Married, but withhold at higher
          Single rate" on OTC Form OK-W-4, use the appropriate Single Persons
          withholding table. »
          Arrondi : « Round to the nearest whole dollar by dropping any amount under
          50 cents and increasing amounts from 50 to 99 cents to the next higher
          dollar. » Le moteur n'arrondit pas (comme pour tous les autres Etats).
       3. PAS DE TAXE LOCALE SUR LES SALAIRES TROUVEE : le OW-2 et la page « Withholding
          Tax » de l'agence (https://oklahoma.gov/tax/businesses/withholding.html,
          lue le 2026-10-06) ne decrivent qu'une retenue d'Etat, versee a l'agence :
          « Withholding tax is the amount that an employer withholds from employees'
          wages and pays directly to the state. » NEGATIF NON PROUVABLE : la page dit
          « we found no », jamais « Oklahoma has no ». Aucune source officielle
          affirmant l'absence d'impot local sur les salaires n'a ete trouvee (les
          sites tiers le disent : non retenus).
       4. PAS D'ASSURANCE INVALIDITE NI DE CONGE PAYE D'ETAT TROUVES : aucun document
          lu (OW-2, OK-W-4, pages de l'OESC) n'en decrit une ; « we found no ».
       5. ASSURANCE CHOMAGE. Oklahoma Employment Security Commission, « Paying
          Unemployment Tax » (https://oklahoma.gov/oesc/employers/tax.html, lue le
          2026-10-06) : « Most Oklahoma employers are required to pay a tax to the
          Oklahoma Unemployment Insurance (UI) Trust Fund. » Et OES-175 (Employer
          Handbook, Rev. 08-2024, https://oklahoma.gov/content/dam/ok/en/oesc/documents/forms/OES-175.pdf).
          Aucune retenue salariale decrite : pas d'employeePrograms. ⚠️ La page
          « Contribution Rates » affiche le millesime 2027 (base salariale « $24,400 »,
          lue le 2026-10-06) : le montant de la base 2026 N'A PAS ETE LU, ne pas
          l'ecrire sur la page.
       6. NON MODELE : personnes a charge (1 000 $ chacune), allowances
          supplementaires (ligne 4), retenue supplementaire (ligne 6), statut
          « Exempt » (lignes 7 a 9), deduction de la pension militaire, non-residents,
          primes, chef de famille (table Single).
       ----------------------------------------------------------------------- */
    oklahoma: {
      name: "Oklahoma",
      abbr: "OK",
      incomeTax: {
        hasIncomeTax: true,
        /* Aucune deduction standard dans la formule de retenue (la tranche a 0 %
           la contient). 1 000 $ par allowance, deduits AVANT les tranches. */
        personalExemption: {
          single: 1000,
          marriedJoint: 2000,
          headOfHousehold: 1000
        },
        brackets: {
          single:          [[10100, 0], [11250, 0.025], [13550, 0.035], [Infinity, 0.045]],
          marriedJoint:    [[20200, 0], [22500, 0.025], [27100, 0.035], [Infinity, 0.045]],
          headOfHousehold: [[10100, 0], [11250, 0.025], [13550, 0.035], [Infinity, 0.045]]
        }
      }
    },

    /* =======================================================================
       LOUISIANA  -  lu le 2026-10-06 (revenue.louisiana.gov, dam.ldr.la.gov,
       legis.la.gov, senate.la.gov : HTTP 200 ; laworks.net (Louisiana Workforce
       Commission) repond 403 « Sorry, you have been blocked » (Cloudflare) a curl ET a un
       Chrome pilote, en-tete navigateur compris : non lu, non cite)
       38e Etat. Moteur : AUCUN mecanisme nouveau. Meme forme que l'Indiana et la Georgie :
       un taux unique (brackets a une tranche) + standardDeduction par statut.
       SERP : non mesuree en geo US (a faire en GSC / SEMrush avant la page).
       -----------------------------------------------------------------------
       1. LA FORMULE DE RETENUE. Louisiana Department of Revenue, « LOUISIANA WITHHOLDING
          TABLES AND FORMULAS, Effective on or after January 1, 2026 », R-1306 (1/26)
          (PDF 21 p., https://dam.ldr.la.gov/taxforms/1306-1-26.pdf, telecharge et lu en
          PyMuPDF + pdftotext le 2026-10-06 ; liste sur
          https://revenue.louisiana.gov/tax-forms/businesses/?tax_type=withholding).
          « COMPUTER FORMULA METHOD », p. 2, verbatim :
            « The overall structure of the formulas used to compute the withholding tax is to
            calculate the tax on the total wage amount and then subtract the amount of tax
            calculated on the standard deduction that the taxpayer claims for withholding
            purposes. »
            « 2026 Standard Deduction: 1. Single Individual and Married-Separate . . . $12,875
            2. Married-Joint Return, Qualified Surviving Spouse, or Head of Household . . . $25,750 »
            « Formulas - Based on a 3.09% Withholding Rate: 1. No Standard Deduction W= S * .0309
            2. Single Individual and Married-Separate W= (S - (12,875/N)) * .0309
            3. Married-Joint Return, Qualified Surviving Spouse, or Head of Household
            W= (S - (25,750/N)) * .0309 »
            « Remember, if any of the variables in the formula are negative, the negative
            variable should be considered zero. »
          => en annuel (N = 1) : retenue = max(0, brut - deduction) x 3,09 %. brackets =
          [[Infinity, 0.0309]], standardDeduction par statut. Aucune exemption, aucune
          personne a charge, aucune soustraction de l'impot federal dans la formule.
          Les 735 lignes des tables imprimees (p. 3-21) se recoupent, cellule par cellule
          (2 505), avec cette formule au centime pres : .tooling/test/verif-retenue-la.js.
          CONSTAT : le texte dit « Daily payroll 365 » mais la table journaliere ne se recoupe
          qu'avec N = 260 ; le site ne chiffre pas la paie journaliere. Autre coquille du PDF : p. 3,
          « If your employee claims "2" ... use column 1 » (la colonne imprimee pour « 2 » est la 2).
       2. POURQUOI 3,09 % ET NON 3 %. Louisiana Department of Revenue, FAQ « Why do the withholding
          tables use 3.09%? »
          (https://revenue.louisiana.gov/tax-education-and-faqs/faqs/income-tax-reform/why-do-the-withholding-tables-use-3-09/),
          verbatim : « The withholding tables utilize a rate of 3.09% rather than the 3% income tax rate
          to provide a cushion. This cushion reduces the chances that the taxpayer will have a balance
          due with their return. Any amount withheld in excess of the tax liability is refundable. »
          => la page doit dire que l'Etat RETIENT 3,09 % et que l'impot de la declaration est a 3 %.
       3. LE TAUX DE LA DECLARATION. Meme site, FAQ « What are the individual income tax rates and
          brackets? »
          (https://revenue.louisiana.gov/tax-education-and-faqs/faqs/income-tax-reform/what-are-the-individual-income-tax-rates-and-brackets/),
          verbatim : « For taxable periods beginning on or after January 1, 2025, the individual
          income tax rate is a flat 3%. The graduated brackets and rates for income tax have been
          repealed. » ; Revenue Information Bulletin 25-012 (7 mars 2025,
          https://dam.ldr.la.gov/lawspolicies/RIB-25-012-Louisiana-Individual-Income-Tax-Reform-1.pdf) :
          « Act 11 repeals the graduated rates and brackets for individuals in favor of a flat 3% tax
          rate applicable to all taxable income. » et « The additional exemptions for dependents,
          blind persons, and persons over age 65 were repealed. » (donc pas d'exemption a modeliser).
       4. LA DEDUCTION STANDARD 2026. La Revised Statute 47:294 (https://legis.la.gov/Legis/Law.aspx?d=101761),
          verbatim : « For tax year 2025, the amount of the standard deduction shall be as follows:
          (1) Single Individual and Married-Separate $12,500.00 (2) Married-Joint Return, a Qualified
          Surviving Spouse, and Head of Household 200% of the dollar amount provided for Single
          Individuals B. Beginning January 1, 2026, and thereafter, the amount of the standard deduction
          ... shall be adjusted annually ... (CPI-U) ». Le montant 2026 (12 875 $ / 25 750 $) est celui
          du R-1306, pas un calcul du site. Statuts du site : single = « 1 », marriedJoint = « 2 »,
          headOfHousehold = « 2 » (Form R-1300 (L-4), 1/26, Block A : « Enter "1" to claim a standard
          deduction if your filing status is single or married filing separate ... Enter "2" to claim a
          standard deduction if your filing status is married filing jointly, head of household, or
          qualifying surviving spouse », https://dam.ldr.la.gov/taxforms/1300-1-26-F.pdf). Le choix « 0 »
          (« No deduction », retenue maximale) et la ligne 7 (retenue supplementaire) ne sont pas modelises.
       5. TAXES LOCALES. Louisiana Constitution, Art. VII, §4(C)
          (https://senate.la.gov/Documents/Constitution/Article7.html, HTTP 200), verbatim :
          « (C) Political Subdivisions; Prohibitions. A political subdivision of the state shall not levy
          a severance tax, income tax, inheritance tax, or tax on motor fuel. »
          => aucune ligne locale. La page peut citer cet article ; pas d'impot de paroisse a modeliser.
       6. ASSURANCE CHOMAGE. Louisiana Workforce Commission : 403, NON LU. Source officielle utilisable :
          Louisiana R.S. 23:1531(A) (https://legis.la.gov/legis/Law.aspx?d=83573), verbatim : « These
          contributions shall become due and be paid by each employer to the administrator for the fund
          ... and shall not be deducted, in whole or in part, from the wages of individuals in the
          employer's employ. » => aucune retenue salariee de chomage : pas d'entree employeePrograms.
          Le montant de l'assiette patronale n'est pas cite (LWC illisible).
       7. PAS D'ASSURANCE INVALIDITE NI DE CONGE PAYE D'ETAT TROUVE (SDI, PFML) : ni le DOR ni les
          statuts lus n'en decrivent ; « we found no », jamais « Louisiana has no ».
       8. NON MODELISE : colonne « 0 » (aucune deduction), ligne 7 de la L-4 (ajustement), retenue sur les
          primes (le R-1306 n'en dit rien : « we found no »), non-residents / athletes professionnels
          (FAQ du DOR), et la deduction de l'impot federal payee que l'article VII §4(A) de la
          Constitution mentionne (« Federal income taxes paid shall be allowed as a deductible item in
          computing state income taxes ») : la formule du R-1306 n'en tient AUCUN compte ; le site suit
          la formule, la page decrit la retenue, pas la declaration.
       ----------------------------------------------------------------------- */
    louisiana: {
      name: "Louisiana",
      abbr: "LA",
      incomeTax: {
        hasIncomeTax: true,
        /* « 2026 Standard Deduction » du R-1306 : « 1 » = single et married-separate ;
           « 2 » = married-joint, qualified surviving spouse, head of household. */
        standardDeduction: {
          single: 12875,
          marriedJoint: 25750,
          headOfHousehold: 25750
        },
        /* « Formulas - Based on a 3.09% Withholding Rate » : W = (S - D/N) * .0309. */
        brackets: {
          single:          [[Infinity, 0.0309]],
          marriedJoint:    [[Infinity, 0.0309]],
          headOfHousehold: [[Infinity, 0.0309]]
        }
      }
    },

    /* =======================================================================
       IOWA  -  lu le 2026-10-07 (revenue.iowa.gov, workforce.iowa.gov,
       legis.iowa.gov : HTTP 200 a curl avec un User-Agent de navigateur)
       39e Etat. Moteur : AUCUN mecanisme nouveau. Taux unique + deduction par
       statut (standardDeduction) + un credit par « allowance » retranche de
       l'impot APRES calcul, comme les allowances de l'Oregon
       (withholdingAllowances, plafond de revenu infini).
       -----------------------------------------------------------------------
       1. LA FORMULE DE RETENUE. Iowa Department of Revenue, « Iowa Individual Income
          Tax Withholding Formula », « Effective January 1, 2026 », « Released November
          2025 » (PDF, https://revenue.iowa.gov/media/53/download?inline, telecharge et lu
          en pdftotext le 2026-10-07 ; liste sur
          https://revenue.iowa.gov/taxes/tax-guidance/withholding-tax/iowa-withholding-tax-information).
          Citations :
            « Step 1. Determine T1. T1 = G - D (G: Gross taxable wages for the pay period;
            D: Deduction for the pay period) »
            « Note that the deduction amount in this calculation step is not the same as the
            federal standard deduction amount. »
            « Annually $13,000.00 $19,500.00 $26,000.00 » (colonnes A : « Other, or Married
            Filing Jointly with Spouse Having Earned Income » ; B : « Head of Household » ;
            C : « Married Filing Jointly with Spouse Having No Earned Income, or Qualified
            Surviving Spouse »)
            « Step 2. Determine T2. T2 = T1 x 3.80% (or 0.038) »
            « Step 3. Determine T3. T3 = T2 - (W / P) (W: Total allowance amount on the IA
            W-4; P: Number of pay periods per year) »
            « Step 4. Determine T4, or Withholding Amount per Pay Period. T4 = T3 + A »
          => en annuel (P = 1) : retenue = max(0, brut - D) x 3,8 % - W, jamais negative.
          Exemple 1 du PDF (biweekly 2 100 $, « Other », 40 $ d'allowance) : 59,26 $.
          Pas d'exemption, pas de soustraction de l'impot federal dans la formule.
       2. LE TAUX. Iowa Department of Revenue, communique du 2025-10-21 (« IDR announces 2026
          individual income tax and interest rates »,
          https://revenue.iowa.gov/press-release/2025-10-21/idr-announces-2026-individual-income-tax-and-interest-rates,
          lu le 2026-10-07), verbatim : « Since the enactment of Iowa Senate File 2442 in May
          2024, Iowa law provides for a flat tax rate of 3.8 percent. In 2026, all levels of
          taxable individual income will be subject to this rate. » Meme taux que la formule.
       3. LES ALLOWANCES. 2026 IA W-4 (form 44-019a, 11/13/2025, PDF,
          https://revenue.iowa.gov/media/4324/download?inline, lu le 2026-10-07), instructions,
          ligne 1 : « (a) $40 allowance for yourself or $80 allowance if you are unmarried and
          eligible to claim head of household status. [...] (b) If you are married and your
          spouse either does not work or is not claiming allowances on a separate W-4, you may
          claim the following allowances for them: $40 for your spouse [...] (d) To have the
          highest amount of tax withheld claim "$0" on line 1. » Statuts du site : single = 40 $
          ; marriedJoint = 80 $ (soi + conjoint sans revenu : colonne C, D = 26 000 $) ;
          headOfHousehold = 80 $ (D = 19 500 $). Choix de modelisation DIT sur la page : le
          moteur suppose les allowances personnelles de la ligne 1, et aucune des lignes 2 a 6
          (personnes a charge 40 $ chacune, deductions detaillees, ajustements, credit de garde
          d'enfant, exemption federale des 65 ans et plus). « Married filing jointly » avec un
          conjoint qui a un revenu = colonne A (celibataire) : non modelise, la page le dit.
          Tables imprimees : colonne « $40.00-$79.99 » (celibataire), « $80.00-$119.99 » (les deux autres).
       4. LES TABLES IMPRIMEES : « Iowa Withholding Tables », meme date, classeur Excel
          publie par l'agence (https://revenue.iowa.gov/media/54/download?inline, 18 feuilles,
          2 848 lignes, 31 328 cellules), recoupe cellule par cellule :
          .tooling/test/verif-retenue-ia.js (au centime, ECART ZERO, avec la regle des exemples du
          PDF : T2 arrondi au cent, puis T3 arrondi au cent, au milieu de chaque tranche).
          « If annual wages are at least $102,000, multiply the excess over $101,500.00 by
          3.80% (.038) and add it to the last amount in the applicable column. » Paie
          journaliere : P = 260 (« Daily 260 »), cette fois le texte et la table concordent.
       5. TAXES LOCALES : SURTAXE D'ECOLE ET SURTAXE EMS. revenue.iowa.gov, instructions de
          l'IA 1040 « School District Surtax/Emergency » (2025 ; lu le 2026-10-07,
          https://revenue.iowa.gov/taxes/tax-guidance/individual-income-tax/1040-expanded-instructions/school-district-surtaxemergency),
          verbatim : « Multiply the amount on line 18 by the surtax rate and enter the result. »
          « Taxpayers without children, or without children in public school, are still
          subject to this tax. » « Appanoose, Cass, Pocahontas, Sac, Shelby, and Winnebago are
          the only counties that have an EMS surtax. » Note de la liste 2025 : « Rates for residents of Appanoose, Cass, Pocahontas, Sac, Shelby, and Winnebago counties include a 1 percent local option surtax for Emergency Medical Services. » Liste des taux 2025 (« IOWA COUNTIES,
          SCHOOL DISTRICT NUMBERS, SURTAX RATES FOR 2025 », PDF 2 p.,
          https://revenue.iowa.gov/media/4382/download?inline, lu le 2026-10-07) : de 0 % a 20 %
          de l'impot de l'Iowa selon le district (3 districts a 20 % : Postville, Fremont-Mills,
          East Mills). ELLE N'EST PAS DANS LA FORMULE DE RETENUE : l'IA W-4 2026, instructions,
          ligne 8, dit : « If you reside in a school district that imposes school district surtax,
          consider reducing the amount of allowances shown on lines 1-6, or have additional tax
          withheld on line 8. » => preuve positive que l'employeur ne la retient pas par defaut ;
          non modelee, la page le dit. La liste de taux 2026 n'a pas ete lue : la page ne chiffre
          que 2025 et le dit.
       6. ASSURANCE CHOMAGE. Iowa Workforce Development, communique du 2025-06-30
          (https://workforce.iowa.gov/media/2622/download, lu le 2026-10-07) : « Iowa employers pay
          unemployment insurance taxes for each employee based on a rate assigned to the
          employer [...] multiplied by the "taxable wage base" ». Et Code of Iowa 96.15(1)
          (https://www.legis.iowa.gov/docs/code/96.15.pdf, lu le 2026-10-07) : « No employer shall
          directly or indirectly make or require or accept any deduction from wages to finance the
          employer's contributions required from the employer ». => aucune retenue salariee de
          chomage : pas d'employeePrograms. Base salariale (20 400 $ annoncee pour 2026) non citee
          sur la page : source IWD de juin 2025, non reverifiee a une page de taux 2026.
       7. PAS D'ASSURANCE INVALIDITE NI DE CONGE PAYE D'ETAT TROUVES : aucun document lu (formule, IA W-4,
          IWD, chapitre 96) n'en decrit un ; « we found no », jamais « Iowa has no ».
       8. NON MODELE : lignes 2 a 6 de l'IA W-4 (personnes a charge, deductions detaillees,
          ajustements, garde d'enfant, exemption federale), ligne 8 (retenue supplementaire),
          statut « EXEMPT », conjoint avec revenu (colonne A), primes, non-residents, surtaxes,
          anciens IA W-4 (2023 et avant : allowances comptees en nombre x 40 $).
          401(k) : la formule dit « Certain payments made by the employer into employee retirement
          plans or for employee health insurance are not considered taxable wages » ; elle ne dit
          rien des cotisations du salarie : choix de modelisation, dit sur la page.
       ----------------------------------------------------------------------- */
    iowa: {
      name: "Iowa",
      abbr: "IA",
      incomeTax: {
        hasIncomeTax: true,
        /* « Deduction Amounts by Pay Period (Denoted as D) », ligne « Annually » : colonne A
           (Other), B (Head of Household), C (married, conjoint sans revenu). */
        standardDeduction: {
          single: 13000,
          marriedJoint: 26000,
          headOfHousehold: 19500
        },
        /* « T2 = T1 x 3.80% (or 0.038) ». */
        brackets: {
          single:          [[Infinity, 0.038]],
          marriedJoint:    [[Infinity, 0.038]],
          headOfHousehold: [[Infinity, 0.038]]
        },
        /* « T3 = T2 - (W / P) » : W = 40 $ par allowance personnelle (IA W-4, ligne 1) ; credit
           retranche de l'impot apres calcul, jamais en dessous de zero, pour tous les salaires. */
        withholdingAllowances: {
          perFiler: { single: 1, marriedJoint: 2, headOfHousehold: 2 },
          credit: 40,
          noneAbove: { single: Infinity, marriedJoint: Infinity, headOfHousehold: Infinity }
        }
      }
    },

    /* =======================================================================
       KENTUCKY  -  lu le 2026-10-07 (revenue.ky.gov, ui.ky.gov, apps.legislature.ky.gov,
       web.sos.ky.gov : HTTP 200 ; kcc.ky.gov, labor.ky.gov, onestop.ky.gov : HTTP 403 au curl, non lus, non cites ;
       louisvilleky.gov : 403, lexingtonky.gov : 404 -> aucun taux local lu)
       40e Etat. Moteur : AUCUN mecanisme nouveau. Meme forme que la Louisiane et l'Indiana :
       un taux unique (brackets a une tranche) + standardDeduction (meme montant aux 3 statuts).
       SERP : non mesuree en geo US (a faire en GSC / SEMrush avant la page). SEMrush
       (data/semrush-us-paycheck-2026-09-01.csv) : « paycheck calculator kentucky » 1 000 / mois, KD 14.
       -----------------------------------------------------------------------
       1. LA FORMULE DE RETENUE. Kentucky Department of Revenue, « 2026 KENTUCKY WITHHOLDING TAX
          FORMULA », 42A003 (TCF)(10-2025) (PDF 1 p.,
          https://revenue.ky.gov/Forms/2026%20Withholding%20Formula.pdf, telecharge et lu en PyMuPDF
          le 2026-10-07), verbatim :
            « 2026 Kentucky Standard Deduction: $3,360 »
            « 2026 Kentucky Tax Rate: 3.5% of taxable income »
            « Wages for the pay period multiplied by the number of annual pay periods equals annual
            wages. Annual wages minus the Kentucky standard deduction equals annual Kentucky wages.
            Compute tax on wages using the 3.5% Kentucky flat tax rate to determine gross annual
            Kentucky tax. Divide the gross annual Kentucky tax by the number of annual pay periods to
            determine the Kentucky withholding tax for the pay period. »
          => en annuel : retenue = (brut - 3 360) x 3,5 %. brackets = [[Infinity, 0.035]],
          standardDeduction 3 360 aux trois statuts.
          Exemples imprimes (recalcules a la main) : mensuel 3 270 x 12 = 39 240 ; - 3 360 = 35 880 ;
          x 3,5 % = 1 255,80 ; / 12 = 104,65 : EXACT. Bimensuel 1 500 x 26 = 39 000 ; - 3 360 = 35 640 ;
          x 3,5 % = 1 247,40 ; / 26 = 47,98 : le PDF imprime « $35,730 x 3.5% = $1,247.40 » (35 730
          est une coquille : 35 640 x 0,035 = 1 247,40) et « $47 » (47,98 tronque). Le site suit la
          formule, pas ces deux coquilles.
          « NOTE: If you receive more than one W-2 annually, you may need to withhold an extra $117.60. »
          (= 3 360 x 3,5 % : la deduction n'est accordee qu'une fois ; non modelise, un seul employeur.)
       2. LE CALCULATEUR OFFICIEL DU DOR. « 2026 Employer Withholding Calculator.xlsx »
          (https://revenue.ky.gov/Business/Documents/2026%20Withholding%20Tax%20Calculator.xlsx, lien de
          https://revenue.ky.gov/Business/Pages/Employer-Payroll-Withholding.aspx, telecharge le 2026-10-07).
          Feuille cachee « Hidden Table », cellule H7 (idem H8...) :
            IF(C7>0, (((C7*N)-3360)*(3.5/100))/N, "")  avec N = 365 (quotidien), 52, 26, 24, 12, 1,
            puis D7 = IF(H7>0, H7, 0)  => retenue jamais negative (plancher a 0).
          Le tableur confirme 3 360 et 3,5 % ; ".tooling/test/verif-retenue-ky.js" relit les 1 994
          formules et exige le meme 3360 et le meme 3.5 partout.
       3. LE MONTANT 3 360 $. Kentucky Department of Revenue, communique « Kentucky DOR Announces 2026
          Standard Deduction » (https://revenue.ky.gov/News/Pages/Kentucky-DOR-Announces-2026-Standard-Deduction.aspx),
          verbatim : « FRANKFORT, Ky. (September 4, 2025) — Each year, the Kentucky Department of
          Revenue calculates the individual standard deduction in accordance with KRS 141.081. After
          adjusting for inflation, the standard deduction for 2026 is $3,360, an increase of $90. »
       4. LE TAUX 3,5 %. https://revenue.ky.gov/Business/Pages/Employer-Payroll-Withholding.aspx,
          verbatim : « The Kentucky Withholding Tax rate will be 3.5% for tax year 2026. » ; livret
          « Withholding on Salaries and Wages under the Kentucky Income Tax Law », 42A003 (10-25),
          p. 7 (https://revenue.ky.gov/Forms/42A003.pdf), verbatim : « All Kentucky wage earners are
          taxed at a flat 3.5% tax rate with a standard deduction allowance annually adjusted by the
          Department of Revenue in accordance with KRS 141.081(2)(a). There are no personal exemptions. »
          => aucune exemption personnelle, aucune personne a charge, pas de statut dans la formule.
          Form K-4 : la version 2026 n'a PAS ete trouvee ; la 2025 (42A804 (K-4)(11-2024),
          https://revenue.ky.gov/Documents/42A804%20(K-4)%20(2025).pdf, 4 % et 3 270 $, perimee) ne
          contient que des cases d'exoneration et une retenue supplementaire : pas de statut, pas
          d'allowances. Le livret 2026 ci-dessus fait foi pour le taux et la deduction.
       5. RECIPROCITE (non modelisee, mais citee par la page possible). K-4 2025 et livret, verbatim :
          « You may be exempt from withholding if you work in Kentucky but reside in one of the
          following reciprocal states: Illinois, Indiana, Michigan, West Virginia, Wisconsin, Virginia
          and you commute daily or Ohio and you are not a shareholder-employee who is a "twenty (20)
          percent or greater" direct or indirect equity investor in a S corporation. »
       6. IMPOTS LOCAUX D'OCCUPATION (« occupational license tax ») : NON MODELISES, DIT SUR LA PAGE.
          Interim Joint Committee on Local Government, « Occupational Taxing in Kentucky », 21 octobre
          2025 (KACo / KLC ; Kentucky Legislative Research Commission,
          https://apps.legislature.ky.gov/CommitteeDocuments/26/35676/Oct%2021%20202%20KACo_KLC%20Occupational%20Taxes%20Presentation.pdf,
          lu le 2026-10-07) : « KRS 92.281 Allows cities and counties to levy a tax on wages, net
          profits, and certain business activities. » ; « KRS 68.197 Applies if a city is in a county
          with 30,000+ population. Requires a credit: taxpayers who pay a city license fee get a credit
          against their county license fee. » ; tableau « Gross Earnings (Payroll) : 170 cities, 87
          counties ». Secretary of State, https://web.sos.ky.gov/occupationaltax/ (lu le 2026-10-07) :
          liste deroulante de 228 « tax districts » (villes, comtes, commissions scolaires) et AUCUN taux.
          LRC, Local Government Mandate Statement HB 518/GA (2026 RS,
          https://apps.legislature.ky.gov/recorddocuments/note/26RS/hb518/LM.pdf), citant KACo : « as of
          January 2025, 87 counties levied an occupational license tax, with all 87 taxing payroll ...
          at rates ranging from 0.50 percent to 2.5 percent, with a median rate of 1 percent » et
          (KLC 2023) « approximately 173 Kentucky cities ... median rates of 1.375 percent on payroll ».
          => des centaines de couches (ville + comte + ecole, avec credit entre ville et comte), aucune
          table officielle de TAUX lue : le moteur ne les modelise pas. La page dit « we found » :
          le net affiche est AVANT toute taxe locale d'occupation ; elle est souvent a la charge du
          salarie sur le bulletin MAIS aucune source lue ne dit QUI la retient (INDETERMINE) :
          ecrire « may apply », jamais « your employer withholds ».
       7. ASSURANCE CHOMAGE. Kentucky Office of Unemployment Insurance, « KY OUI Employer Guide 2026 »
          (https://ui.ky.gov/Documents/KY-OUI_Employer%20Guide_2026.pdf, 50 p., lu le 2026-10-07),
          p. 4, verbatim : « You, the employer, pay for this support through unemployment taxes on your
          payroll. Unemployment insurance programs are supported through a combination of federal and
          state taxes paid by employers. » ; p. 6 : « In 2026, the taxable wage base was $12,000. »
          => aucune retenue salariee : pas d'entree employeePrograms. (kcc.ky.gov : 403, non lu.)
       8. PAS D'ASSURANCE INVALIDITE NI DE CONGE PAYE D'ETAT TROUVE (SDI, PFML) : ni le DOR (livret
          42A003, formule, calculateur) ni le guide OUI n'en decrivent ; « we found no », jamais
          « Kentucky has no ». Non cherche : le site du Kentucky sur FMLA/paid leave.
       9. NON MODELISE : retenue supplementaire (K-4), exoneration (K-4 cases 1-4), second W-2 (+117,60 $),
          paie quotidienne (le calculateur du DOR utilise 365 ; le site ne chiffre pas le quotidien),
          primes (le livret : « withholding tax rate for gambling winnings is 3.5 percent », rien sur
          les primes : « we found no »), non-residents.
       ----------------------------------------------------------------------- */
    kentucky: {
      name: "Kentucky",
      abbr: "KY",
      incomeTax: {
        hasIncomeTax: true,
        /* « 2026 Kentucky Standard Deduction: $3,360 » : un seul montant, pas de statut dans la formule. */
        standardDeduction: {
          single: 3360,
          marriedJoint: 3360,
          headOfHousehold: 3360
        },
        /* « 2026 Kentucky Tax Rate: 3.5% of taxable income » (taux unique, pas de tranche). */
        brackets: {
          single:          [[Infinity, 0.035]],
          marriedJoint:    [[Infinity, 0.035]],
          headOfHousehold: [[Infinity, 0.035]]
        }
      }
    },

    /* =======================================================================
       DELAWARE  -  lu le 2026-10-13 (revenue.delaware.gov, revenuefiles.delaware.gov,
       laborfiles.delaware.gov, delcode.delaware.gov : HTTP 200 ; wilmingtonde.gov : 403 a curl,
       lu avec un navigateur reel, profil ephemere, le meme jour)
       42e Etat. Moteur : AUCUN mecanisme nouveau. standardDeduction par statut + brackets
       progressives + taxCredit (credit de 110 $ par exemption, retranche de l'impot apres
       calcul, sans extinction) + employeePrograms (conge paye). Meme famille que le Massachusetts.
       -----------------------------------------------------------------------
       1. LA FORMULE DE RETENUE. Delaware Division of Revenue, « Employer's Guide (Withholding
          Regulations and Employer's Duties) »
          (https://revenue.delaware.gov/employers-guide-withholding-regulations-employers-duties/,
          page modifiee le 2026-01-09 d'apres ses metadonnees, lue le 2026-10-13), Section 17,
          « Computing Withholding Taxes », verbatim : « An approved method, based on annualized
          wages, is shown below. » Etapes lues : annualiser (« daily gross by 300, weekly gross by
          52, monthly gross by 12, semi-monthly gross by 24 and bi-weekly by 26 ») ; « Determine
          the standard deduction; $3,250 if the taxpayer is single, $6,500 for married filing
          jointly or $3,250 or married filing separate returns. » ; « Determine taxable income by
          subtracting the standard deduction » ; table « Tax Computation Table Effective January 1,
          2025 » ; « Multiply the number of employee's personal exemption by $110. » ; « Subtract
          the total amount of the employee's personal exemption credit (Step 5) from the computed
          tax » ; « Divide the resulting amount by the appropriate number of payroll period ».
          ATTENTION : c'est le DERNIER bareme que la Division publie. Elle l'etiquette « Effective
          January 1, 2025 » et ses tables de retenue « Effective January 1, 2025 (No changes from
          January 1, 2014) ». Aucune table etiquetee 2026 n'existe : la page dit « the Division's
          current guide », jamais « the 2026 tables ». Le site ne trouve aucun changement 2026 :
          la page « Tax Season Updates » (lue le 2026-10-13) ne traite que l'annee d'imposition
          2025 et ne mentionne aucun changement de taux, de deduction ou de credit.
          Le tableau imprime donne « Pay / Plus / On Amounts Over » : 0,00/0,00 %/0 ; 0,00/2,20 %/2 000 ;
          66,00/3,90 %/5 000 ; 261,00/4,80 %/10 000 ; 741,00/5,20 %/20 000 ; 1 001,00/5,55 %/25 000 ;
          2 943,50/6,60 %/60 000. Les bases se recoupent entre elles : 3 000 x 2,20 % = 66 ;
          + 5 000 x 3,90 % = 261 ; + 10 000 x 4,80 % = 741 ; + 5 000 x 5,20 % = 1 001 ;
          + 35 000 x 5,55 % = 2 943,50. Exemple imprime (celibataire, 1 allowance, 25 000 $) :
          « Tax on $21,750.00 ($741.00 + $91.00 [$1,750.00 x 5.20%]) » = 832,00 $ ; moins 110 $ =
          722,00 $ par an : reproduit par ce moteur. Tables par periode (daily16/weekly16/bi-wk16/
          semi-mth16/month16.pdf, revenuefiles.delaware.gov/docs/) recoupees par
          .tooling/test/verif-retenue-de.js.
       2. DEDUCTION STANDARD : 3 250 $ celibataire et chef de famille, 6 500 $ couple en commun.
          Guide (ci-dessus) pour le celibataire et le couple. Chef de famille : le guide ne le nomme
          pas ; formulaire PIT-RES 2025 (« Revision 20260407 »,
          https://revenuefiles.delaware.gov/2025/PITForms_Instructions/PIT-RES_2025-01_PaperInteractiveIPM.pdf,
          lu le 2026-10-13) verbatim : « Filing Statuses 1, 3, & 5 enter $3250 in Column B; Filing
          Status 2 enter $6500 in Column B » ; les instructions (« FILING STATUS 5 - HEAD OF
          HOUSEHOLD ») confirment que le statut 5 est le chef de famille. Choix du site : 3 250 $.
       3. CREDIT PERSONNEL : 110 $ par exemption. Guide, verbatim : « Multiply the number of
          employee's personal exemption by $110. » ; instructions PIT-RES 2025, ligne 27a :
          « Example: If you filed your federal return as married filing jointly and have no
          dependents, enter $220. » Statuts du site : single = 1 (110 $) ; marriedJoint = 2 (220 $) ;
          headOfHousehold = 1 (110 $). Les personnes a charge ne sont pas demandees. Le guide dit
          que l'employeur « may rely upon the number of Federal withholding exemptions claimed by
          the employee » et que le salarie remet un « Federal Form W-4 or W-4A ». Credit additionnel
          de 110 $ a 60 ans et plus (ligne 27b) et deduction supplementaire de 2 500 $ a 65 ans et
          plus ou aveugle : non modelises, dits.
       4. CONGE PAYE (Delaware Paid Leave). 19 Del. C. § 3705 (delcode.delaware.gov, chapitre 37,
          lu le 2026-10-13), verbatim : « For 2025 and 2026, the contribution rate for medical leave
          benefits as a percentage of wages is 0.4%. » ; « ... family caregiving leave benefits ...
          is 0.08%. » ; « ... parental leave benefits ... is 0.32%. » (total 0,8 %) ; « From the wages
          of an employee for whom a contribution is required under paragraph (b)(1) of this
          section, an employer shall deduct not greater than 50% of the contribution required for
          the employee. » (idem (b)(2), (b)(3)). Division of Paid Leave, FAQ « How Paid Leave Works »
          (laborfiles.delaware.gov/main/pfl/FAQs/DDOL41583_HowPaidLeaveWorks_FAQs_v1.pdf) : « The
          rates are guaranteed through 2026 at 0.8% of wages ... Employers can require their
          employees to pay up to 50% of the cost of the program through payroll deductions. » ;
          Regulations 5.5 : « The required contribution is subject to the FICA limits each year ...
          Once the employee's PFML eligible wages reach the FICA limit in a calendar year, the
          employer and employee's required contributions will cease » ; 6.3 : « the Act's default of
          50/50 ». Page du programme (labor.delaware.gov/delaware-paid-leave/) : « Nine or fewer
          employees : Exempt ; 10 to 24 employees : Parental Leave Only ; 25 or more employees : Full
          Coverage » ; « Employers can require employees to contribute up to half the cost. »
          => PART SALARIE MAXIMALE : 0,40 % (moitie de 0,8 %) pour un employeur de 25 salaries ou plus,
          jusqu'a la base FICA (184 500 $ en 2026). Employeur de 10 a 24 salaries : seulement le
          conge parental (0,32 %), donc 0,16 % au plus. L'employeur PEUT payer plus de sa moitie.
          Le site modelise le MAXIMUM de 0,40 % ; la page dit « up to » et « we assume ».
       5. IMPOT LOCAL : WILMINGTON. City of Wilmington, « Earned Income Tax Regulations » (Revised
          5/25/2023, https://www.wilmingtonde.gov/home/showpublisheddocument/462/638206223264700000,
          liee depuis https://www.wilmingtonde.gov/residents/earned-income-tax-and-net-profits-tax,
          lues le 2026-10-13), Section 201, verbatim : « An annual tax for general revenue purposes
          is imposed on residents of the City regardless of the place where their services are
          performed and on nonresidents of the City, for work done or services rendered in the City
          on salaries, wages, commissions, and other compensation earned on and after July 1, 1978,
          at the rate of one and one quarter percent (1.25%). » ; Section 401 : employeurs tenus de
          retenir, et de remettre, l'impot pour les residents de la ville et, si l'employeur a un lieu de
          travail dans la ville, pour les non-residents qui y travaillent ; § 101 P : les remunerations
          differees (plan de retraite) sont taxees au moment du report. Le taux de 1,25 % est lu dans
          ces Regulations (revision de 2023) : la page ne dit pas « in 2026 ». NON MODELISE (le
          calculateur ne sait pas ou l'on habite ni ou l'on travaille) ; chiffre sur la page :
          1,25 % de 75 000 $ = 937,50 $. Aucune autre taxe locale sur le revenu lue.
       6. AUTRES RETENUES. Pas de retenue de chomage salariee dans les documents lus : non verifie
          par un document de l'agence ; la page dit « we found no », jamais « Delaware has no ».
       7. NON MODELE : credit de 110 $ a 60 ans, deduction de 2 500 $ a 65 ans/aveugle, personnes a
          charge, primes (Section 14 : methode du supplement), impot de la ville de Wilmington,
          employeur de 10 a 24 salaries (0,16 %), employeur qui prend la part salariale a sa charge,
          non-residents (W-4NR).
       ----------------------------------------------------------------------- */
    delaware: {
      name: "Delaware",
      abbr: "DE",
      incomeTax: {
        hasIncomeTax: true,
        standardDeduction: {
          single: 3250,
          marriedJoint: 6500,
          headOfHousehold: 3250
        },
        /* « Multiply the number of employee's personal exemption by $110. » x 1 / 2 / 1.
           Credit retranche de l'impot APRES le calcul, jamais negatif, sans extinction. */
        taxCredit: {
          base: { single: 110, marriedJoint: 220, headOfHousehold: 110 },
          phaseOutStart: { single: 0, marriedJoint: 0, headOfHousehold: 0 },
          phaseOutRate: 0
        },
        /* « Tax Computation Table Effective January 1, 2025 », sur le salaire imposable. */
        brackets: {
          single:          [[2000, 0], [5000, 0.022], [10000, 0.039], [20000, 0.048], [25000, 0.052], [60000, 0.0555], [Infinity, 0.066]],
          marriedJoint:    [[2000, 0], [5000, 0.022], [10000, 0.039], [20000, 0.048], [25000, 0.052], [60000, 0.0555], [Infinity, 0.066]],
          headOfHousehold: [[2000, 0], [5000, 0.022], [10000, 0.039], [20000, 0.048], [25000, 0.052], [60000, 0.0555], [Infinity, 0.066]]
        }
      },
      employeePrograms: [
        { label: "DE paid leave (up to 0.40%)", rate: 0.004, wageCap: 184500 }
      ]
    },

    /* =======================================================================
       WEST VIRGINIA  -  lu le 2026-10-07 (tax.wv.gov, workforcewv.org,
       code.wvlegislature.gov, wheelingwv.gov, charlestonwv.gov : HTTP 200 a curl
       avec un User-Agent de navigateur ; workforcewv.org/employers/ renvoie 403 a curl, non lu)
       41e Etat. Moteur : AUCUN mecanisme nouveau. Meme structure que l'Oklahoma :
       personalExemption (deduite AVANT les tranches) + brackets progressives, une
       table par statut, pas de standardDeduction.
       -----------------------------------------------------------------------
       1. LA FORMULE DE RETENUE. West Virginia Tax Division, « Form WV IT-100.2A »,
          « Tables for Percentage Method of Withholding », « March 2026 » (PDF 4 p.,
          https://tax.wv.gov/Documents/Withholding/it100.2a.pdf, telecharge et lu en
          PyMuPDF le 2026-10-07 ; liste sur
          https://tax.wv.gov/Business/Withholding/Pages/WithholdingTaxForms.aspx :
          « The withholding tax tables have been updated for the 2026 tax year. »).
          Le PDF imprime DEUX baremes, a six periodes de paie chacun :
            pages 1-2 : « TWO EARNER/TWO OR MORE JOBS » (« Married filing jointly, both
            working/individual earning wages from two jobs ») ;
            pages 3-4 : « OPTIONAL ONE EARNER/ONE JOB » (« Single, head of household or
            married with nonemployed spouse »).
          Table annuelle, verbatim : « TABLE 5. ANNUAL Payroll Period - Gross Wage Minus
          $2,000.00 for Each Exemption Claimed Equals Taxable Wage ».
            Bareme « TWO EARNER » (annuel) : jusqu'a 7 500 $ : 2,11 % ; 7 500-18 750 :
            158,25 $ plus 2,81 % ; 18 750-30 000 : 474,38 $ plus 3,16 % ; 30 000-45 000 :
            829,88 $ plus 4,22 % ; au-dela de 45 000 : 1 462,88 $ plus 4,58 %.
            Bareme « ONE EARNER » (annuel) : 10 000 / 25 000 / 40 000 / 60 000 ; bases
            211,00 / 632,50 / 1 106,50 / 1 950,50 ; memes taux.
          LE BAREME PAR DEFAUT EST LE « TWO EARNER » : Tax Division, « Withholding Help and
          General Information », a propos des tables de la Method I (https://tax.wv.gov/Business/Withholding/HelpAndGeneralInformation/Pages/WithholdingHelpAndGeneralInformation.aspx),
          verbatim : « The withholding tables are based on two-earner/two-job income. The
          tables are computed at a higher rate to help in preventing under-withholding for
          married employees filing a joint personal income tax return and for those
          employees earning wages from more than one job. » ; et le formulaire WV IT-104,
          ligne 5 : « If you are Single, Head of Household, or Married and your spouse does
          not work, and you are receiving wages from only one job, and you wish to have your
          tax withheld at a lower rate, you must check the box on line 5. » => sans case
          cochee : bareme TWO EARNER. Le site modelise ce defaut pour les trois statuts ;
          la page dit ce que change la case 5 (bareme ONE EARNER). La page d'aide ecrit « Optional
          Two Earner Percentage Method tables are included » : contredit par le PDF (« OPTIONAL
          ONE EARNER/ONE JOB ») et par l'IT-104 ; le PDF et le formulaire font foi.
          Arrondi : meme page d'aide, « apply the appropriate rate, rounding the result to
          the nearest whole dollar ». Le moteur n'arrondit pas (ecart < 0,50 $ par an), dit.
          Base de salaire : « Compensation subject to Federal withholding is subject to West
          Virginia withholding. » (meme page) : le site part du salaire apres 401(k)
          (choix de modelisation, dit sur la page ; la page ne parle pas des cotisations).
       2. LE TAUX. West Virginia Tax Division, « 2026 Income Tax Rate Cut »
          (https://tax.wv.gov/Individuals/Pages/PersonalIncomeTaxReductionBill.aspx, lu le
          2026-10-07), verbatim : « During the 2026 Legislative Session, Governor Morrisey
          promoted SB 392 to deliver an across the board income tax rate cut. It was passed
          and signed into law on March 31, 2026. Effective June 12, 2026, W. Va. Code
          § 11-21-4j will be codified to reflect a 5% income tax cut for all West Virginians
          retroactive to January 1, 2026. » Bareme de la declaration : « Not over $10,000
          2.11% of taxable income / Over $10,000 but not over $25,000 $211.00 plus 2.81% of
          the excess over $10,000 / Over $25,000 but not over $40,000 $632.50 plus 3.16% of
          excess over $25,000 / Over $40,000 but not over $60,000 $1,106.50 plus 4.22% of
          excess over $40,000 / Over $60,000 $1,950.50 plus 4.58% of excess over $60,000 ».
          ATTENTION : 2,22 / 2,96 / 3,33 / 4,44 / 4,82 % sont les taux de 2025. La page
          d'aide de la meme agence cite encore 4,82 % dans son exemple de prime
          (« 4.82% on the two-earner table ») : texte non mis a jour, PAS une source de taux.
       3. LES EXEMPTIONS. Formulaire WV/IT-104 « Employee's Withholding/Exemption
          Certificate » (« Rev. 03/2023 », https://tax.wv.gov/Documents/Withholding/it104.pdf,
          lu le 2026-10-07), verbatim : « Individuals are permitted a maximum of one exemption
          for themselves, plus an additional exemption for their spouse and any dependent
          other than their spouse that they expect to claim on their tax return. » Ligne 2(a) :
          « If MARRIED, one exemption each for husband and wife if not claimed on another
          certificate. » Valeur : 2 000 $ par exemption (IT-100.2.A, table annuelle). Statuts du
          site : single = 1 exemption (2 000 $) ; marriedJoint = 2 (4 000 $, conjoint sans
          certificat propre) ; headOfHousehold = 1 (2 000 $) : les personnes a charge ne sont
          pas demandees par le calculateur (2 000 $ chacune, 91,60 $ de retenue en moins par an
          a la tranche de 4,58 %), comme pour le Wisconsin. Dit sur la page.
       4. LES TABLES IMPRIMEES : les 12 tables de l'IT-100.2.A (2 baremes x 6 periodes)
          recoupees avec la formule par .tooling/test/verif-retenue-wv.js. Annuel : seuils,
          bases a 0,01 $, taux, ECART ZERO. Autres periodes : les seuils sont arrondis a
          l'unite par l'agence (7 500 / 52 = 144,23 imprime 144, mais 45 000 / 52 = 865,38
          imprime 866) : l'ecart a la formule annualisee est mesure et plafonne par le script.
          Le site ne modelise que l'annuel.
       5. NON-RESIDENTS. IT-104, page 2 : « If you are a resident of Kentucky, Maryland, Ohio,
          Pennsylvania or Virginia and your only source of income from West Virginia is wages
          or salaries, you are exempt from West Virginia Personal Income Tax Withholding. » Non
          modelise (le calculateur suppose un salarie qui travaille et vit en Virginie-Occidentale).
       6. TAXES LOCALES. Aucun impot local sur le revenu dans les documents lus ; mais des villes
          imposent une « city service fee » forfaitaire PAR SEMAINE, retenue par l'employeur :
          Wheeling, « City Service Fee Administrative Regulations » (10/8/2019,
          https://www.wheelingwv.gov/media/Finance/City%20Service%20Fee/City%20Service%20Fee%20-%20Regulations.pdf),
          § 2(b) : « that individual's employer shall withhold from that employee's paycheck the
          entire amount of the Fee. » ; Charleston, Bill No. 7757 (adopted Sept. 18, 2017,
          https://www.charlestonwv.gov/sites/default/files/documents/2017-11/City%20Service%20Fee%20Bill%20%207757.pdf),
          Sec. 2-737 : « the fee rate imposed shall be $3.00 per calendar week of employment
          within the city ». Base legale : W. Va. Code § 8-13-13 (https://code.wvlegislature.gov/8-13-13/),
          « to impose by ordinance upon the users of the service reasonable rates, fees, and
          charges ». Montant 2026 non relu : NON MODELISE, la page dit « we found », jamais
          « West Virginia has no local ».
       7. ASSURANCE CHOMAGE. WorkForce West Virginia, « Claimant Handbook » (08.23,
          https://workforcewv.org/wp-content/uploads/2024/05/WFWV-Claimant-Handbook-08.23-2.pdf,
          lu le 2026-10-07), verbatim : « Our state UI program is funded through taxes paid by
          employers. No money is deducted from your paycheck to pay for UI benefits. »
          Enrolled CS for CS SB 1053 (2026, https://www.wvlegislature.gov/Bill_Text_HTML/2026_SESSIONS/RS/bills/sb1053%20sub2%20enr.htm) :
          « an employer shall make payments to the unemployment compensation fund » ; la
          « annual unemployment automation and administration fee » est a la charge de
          l'employeur. => pas d'employeePrograms. Base salariale non citee sur la page.
       8. PAS DE CONGE PAYE NI D'ASSURANCE INVALIDITE D'ETAT TROUVES : aucun document lu (IT-100.2.A,
          IT-104, page d'aide, TSD 381, Claimant Handbook) n'en decrit un ; « we found no »,
          jamais « West Virginia has no ».
       9. NON MODELE : case 5 de l'IT-104 (bareme ONE EARNER), personnes a charge, ligne 6 (retenue
          supplementaire), statut non-resident, reciprocite (KY, MD, OH, PA, VA), city service fee,
          conjoint avec revenu (chaque conjoint a son certificat), primes, arrondi au dollar par
          periode.
       ----------------------------------------------------------------------- */
    "west-virginia": {
      name: "West Virginia",
      abbr: "WV",
      incomeTax: {
        hasIncomeTax: true,
        /* « Gross Wage Minus $2,000.00 for Each Exemption Claimed Equals Taxable Wage »
           (table annuelle) x 1 / 2 / 1 exemptions. Aucune deduction standard dans la formule. */
        personalExemption: {
          single: 2000,
          marriedJoint: 4000,
          headOfHousehold: 2000
        },
        /* Bareme « TWO EARNER/TWO OR MORE JOBS », table annuelle : jusqu'a 7 500 $ 2,11 % ;
           158,25 $ + 2,81 % (7 500-18 750) ; 474,38 $ + 3,16 % (18 750-30 000) ;
           829,88 $ + 4,22 % (30 000-45 000) ; 1 462,88 $ + 4,58 % au-dela de 45 000 $.
           (Les bases imprimees sont les cumuls ARRONDIS au cent : 474,375 -> 474,38.) */
        brackets: {
          single:          [[7500, 0.0211], [18750, 0.0281], [30000, 0.0316], [45000, 0.0422], [Infinity, 0.0458]],
          marriedJoint:    [[7500, 0.0211], [18750, 0.0281], [30000, 0.0316], [45000, 0.0422], [Infinity, 0.0458]],
          headOfHousehold: [[7500, 0.0211], [18750, 0.0281], [30000, 0.0316], [45000, 0.0422], [Infinity, 0.0458]]
        }
      }
    },

    /* =======================================================================
       MISSOURI  -  lu le 2026-10-20 (43e Etat). dor.mo.gov, labor.mo.gov et www.kcmo.gov repondent 403 a curl, a
       WebFetch et a un navigateur Playwright : la source principale est lue par la copie Wayback de l'agence
       (PDF intact, 16 pages) ; stlouis-mo.gov et revisor.mo.gov : HTTP 200 en direct.
       Moteur : AUCUN mecanisme nouveau. Meme forme que le Delaware sans credit : standardDeduction par statut +
       brackets progressives dont la premiere tranche est a 0 %.
       SEMrush (data/semrush-us-paycheck-2026-09-01.csv) : « missouri paycheck calculator » 5 400 / mois, KD 21.
       -----------------------------------------------------------------------
       1. LA FORMULE DE RETENUE. Missouri Department of Revenue, « Employer's Tax Guide », Form-4282
          (« Published by Missouri Department of Revenue, December 2025 » ; pied de page « Form-4282 (Revised 03-2026) »),
          https://dor.mo.gov/forms/4282_2026.pdf (403 en direct) lu dans la copie Wayback du 2026-08-08
          (https://web.archive.org/web/20260808194643if_/https://dor.mo.gov/forms/4282_2026.pdf, 16 pages, pdftotext le
          2026-10-20), page 12, « 2026 Missouri Withholding Tax Formula », verbatim :
            « Step 1--Using Annual Amounts ... 1. Gross Taxable Income -- Determine the employee's total wages for the payroll
            period. Multiply this amount by the number of payroll periods you have in a year. The result is the employee's
            annual wage. (Multiply by: 260 if you pay daily, 52 if you pay weekly, 26 if you pay bi-weekly, 24 if you pay
            semi-monthly, or 12 if you pay monthly.) »
            « 2. Filing Status - Standard Deduction (annual amounts) Single: $16,100 / Married and Spouse Works: $16,100 /
            Married Filing Separate: $16,100 / Married and Spouse Does Not Work (this is determined by the check box on Form
            MO W-4, Line 1, and is not a separate filing status): $32,200 / Head of Household: $24,150 »
            « 3. Missouri Taxable Income -- Subtract the annual Standard Deduction from the annual gross taxable income. »
            « Step 2 1. Missouri Withholding Tax -- Multiply the employee's Missouri taxable income by the applicable annual
            payroll period rate. Begin at the lowest rate and accumulate the total withholding amount for each rate. »
            « 2. Missouri Withholding Tax Per Payroll Period -- Divide the employee's annual Missouri withholding amount by:
            260 if you pay daily, 52 if weekly, 26 bi-weekly, 24 semi-monthly, 12 monthly. »
            « Rounding on Missouri Withholding Reports. You must round the amounts that you withhold from your employees
            to the nearest whole dollar. » (page 3 : « For 1 cent through 49 cents, round down ... For 50 cents through 99
            cents, round up »). Le moteur n'arrondit pas : ecart d'au plus 0,50 $ par paie, dit sur la page.
       2. LE BAREME. Page 13, « Income Tax Withholding Percentage Table (Annual Payroll Period) » : 0,00 % de 0 a 1 348 $ ;
            2,00 % : 1 348,01-2 696 ; 2,50 % : 2 696,01-4 044 ; 3,00 % : 4 044,01-5 392 ; 3,50 % : 5 392,01-6 740 ;
            4,00 % : 6 740,01-8 088 ; 4,50 % : 8 088,01-9 436 ; 4,70 % : 9 436,01 et plus.
            Exemple imprime page 13, verbatim : « Employee is married (spouse works) Annual Gross Taxable Income $35,000.00
            Annual Standard Deduction 16,100.00 Missouri Taxable Income 18,900.00 ... 9,436.00 263.00 ... $ 9,464.00 EXCESS
            x 4.70% $ 444.81 ... $ 707.81 Annual Missouri Withholding ... 707.81 / 12 = $59.00 Monthly Missouri Withholding
            (Rounded to the nearest whole dollar.) ». Recalcule : 1 348 x (2 + 2,5 + 3 + 3,5 + 4 + 4,5) % = 1 348 x 19,5 % =
            262,86 (l'agence imprime 263 : arrondi) ; 9 464 x 4,7 % = 444,808 ; 262,86 + 444,808 = 707,668 (l'agence additionne
            les 263 arrondis : 707,81). Le site calcule le cumul exact (262,86, pas 263) : ecart de 0,14 $ par an au plus. Les
            tables par periode (quotidien ... mensuel) sont les seuils annuels / N arrondis a l'unite (verif-retenue-mo.js).
       3. LE TAUX 4,7 %. « Withhold a flat percentage rate of 4.7 percent of the supplemental wages » (page 12) ; « Missouri
          Income x 4.7% = Missouri Withholding Tax » (artistes non residents, page 2). Taux sommital 4,7 % = celui du bareme.
       4. LES STATUTS DU SITE. single = 16 100 $ ; headOfHousehold = 24 150 $ ; marriedJoint = 32 200 $ = « Married and Spouse
          Does Not Work » (case a cocher de la ligne 1 du MO W-4 ; le guide dit « If the employee is married, but spouse does
          not work, apply the full standard deduction »). Si le conjoint travaille : 16 100 $ ; la page chiffre l'ecart. Meme
          choix que l'Iowa (conjoint sans revenu). Aucune exemption personnelle dans la formule.
       5. PAS DE RECIPROCITE : « Note: Missouri does not have a reciprocity agreement with any other state. » (page 4).
          Resident du Missouri qui travaille dans un autre Etat : « A Missouri employer must withhold Missouri tax if its
          Missouri resident employee performs services in a state with an income tax rate that is lower than Missouri's »
          (page 4), sauf MO W-4C. NON modelise (le calculateur suppose un salarie qui vit et travaille au Missouri).
       6. TAXES LOCALES : l'earnings tax de 1 % de Kansas City et de Saint-Louis. NON MODELISEES, DITES, chiffrees sur la
          page (750 $ a 75 000 $). Saint-Louis, Collector of Revenue,
          https://www.stlouis-mo.gov/government/departments/collector/earnings-tax/index.cfm (HTTP 200, lu le 2026-10-20) :
          « The one percent earnings tax is collected from : Residents of the City of St. Louis, regardless of the location of
          their employer. Employees of businesses located or performing work/services within the City of St. Louis,
          regardless of where they live. » ; page employeurs (.../payroll-tax-info.cfm, lue le 2026-10-20) : « The
          Withholding Tax is a 1% tax imposed on the wages of employees living or working in the City of St. Louis. Every
          employer who has employees working in the City of St. Louis, is required to withhold St. Louis City earnings tax
          on their gross earnings. » ; liste « Taxable and Non-Taxable Items » (.../taxable-items.cfm) : « Deferred
          Compensation (IRC Sec. 401, 403, 414, 457, 501, etc) » figure parmi les revenus NON imposables. Kansas City, « Tax
          Guide for Non-Resident Businesses »
          (https://www.kcmo.gov/city-hall/departments/finance/tax-home/tax-guides/tax-guide-for-non-resident-businesses,
          403 en direct, lu dans la copie Wayback du 2026-06-09), verbatim : « For employees residing in the City limits of
          Kansas City, Mo., 100% of the taxable wages are subject to the withholding tax. As such the employer must withhold
          the one percent earnings tax on all salaries and wages. For employees who are nonresidents of the city,
          withholding is required on the portion of the compensation attributable to services rendered, work performed, or
          other activities engaged in within the City. » ; « taxable earnings include gross compensation less contributions
          to cafeteria plans and qualified deferred compensation plans ». Aucune autre ville lue ; la page dit « we found ».
       7. ASSURANCE CHOMAGE : RSMo § 288.090.1(2) (https://revisor.mo.gov/main/OneSection.aspx?section=288.090, HTTP 200, lu le
          2026-10-20), verbatim : « Contributions shall not be deducted in whole or in part from the wages of individuals in
          employment. » => pas d'employeePrograms.
       8. PAS DE CONGE PAYE NI D'ASSURANCE INVALIDITE D'ETAT TROUVES : ni le guide, ni le MO W-4, ni la formule n'en decrivent ;
          « we found no », jamais « Missouri has no ». Les sites labor.mo.gov et dor.mo.gov (403) n'ont pas pu etre parcourus.
       9. NON MODELE : MO W-4 ligne 2 (retenue supplementaire) et ligne 3 (retenue reduite), exoneration (ligne 4), conjoint
          qui travaille (16 100 $), non-residents (MO W-4A), primes (4,7 % forfaitaire), arrondi au dollar par paie, impots
          locaux.
       ----------------------------------------------------------------------- */
    missouri: {
      name: "Missouri",
      abbr: "MO",
      incomeTax: {
        hasIncomeTax: true,
        /* « Filing Status - Standard Deduction (annual amounts) » : Single 16 100 ; Married and Spouse Does Not Work 32 200 ;
           Head of Household 24 150. */
        standardDeduction: {
          single: 16100,
          marriedJoint: 32200,
          headOfHousehold: 24150
        },
        /* « Income Tax Withholding Percentage Table (Annual Payroll Period) » : 0 % jusqu'a 1 348 $ puis six echelons de
           1 348 $ de large (2 / 2,5 / 3 / 3,5 / 4 / 4,5 %) jusqu'a 9 436 $, puis 4,7 %. Le meme bareme aux trois statuts. */
        brackets: {
          single:          [[1348, 0], [2696, 0.02], [4044, 0.025], [5392, 0.03], [6740, 0.035], [8088, 0.04], [9436, 0.045], [Infinity, 0.047]],
          marriedJoint:    [[1348, 0], [2696, 0.02], [4044, 0.025], [5392, 0.03], [6740, 0.035], [8088, 0.04], [9436, 0.045], [Infinity, 0.047]],
          headOfHousehold: [[1348, 0], [2696, 0.02], [4044, 0.025], [5392, 0.03], [6740, 0.035], [8088, 0.04], [9436, 0.045], [Infinity, 0.047]]
        }
      }
    },

    /* =======================================================================
       KANSAS  -  lu le 2026-10-20 (44e Etat). ksrevenue.gov ne repond pas depuis cette machine (curl : delai
       depasse, HTTP 000) : la source principale est lue dans la copie Wayback de l'agence (PDF intact) ;
       ksrevisor.gov : HTTP 200 en direct.
       Moteur : AUCUN mecanisme nouveau. Meme forme que le Missouri : montant deduit par statut + bareme par statut
       dont la premiere tranche est a 0 %. Ici le bareme DIFFERE selon le statut (seuils celibataire / marie).
       SEMrush (data/semrush-us-paycheck-2026-09-01.csv) : « kansas paycheck calculator » 2 900 / mois, KD 15.
       -----------------------------------------------------------------------
       1. LA FORMULE. Kansas Department of Revenue, « Withholding Tax Guide », KW-100 (Rev. 10-24),
          https://www.ksrevenue.gov/pdf/kw100.pdf lu dans la copie Wayback du 2026-10-09
          (https://web.archive.org/web/20261009005330/https://ksrevenue.gov/pdf/kw100.pdf, PDF, pdftotext et PyMuPDF le
          2026-10-20 ; page de garde : « NEW WITHHOLDING TAX RATES for wages paid on or after July 1, 2024 »). C'est la
          version en ligne a cette date : la copie du 09/10/2026 est celle de l'URL courante de l'agence.
          Pages 5-6 : « The percentage formula is a mathematical formula based on the Kansas personal income tax rates. ...
          To compute the net amount of the payment, you must first calculate the employee's/payee's withholding allowance
          amount and deduct it from the gross wage or payment for the period before using the percentage rate tables. »
          « An individual's withholding allowance amount is their total Kansas individual income tax personal exemption
          amount divided by the number of payroll periods in the calendar year. The personal exemption amount is $9,160
          for those who are single, head of household, or married filing separate. For individuals who are married filing
          joint, the personal exemption amount is $18,320 (equivalent to two exemptions of $9,160). Individuals filing as
          Head of Household may claim an additional withholding allowance in the amount of $2,320. There is also an
          additional $2,320 personal exemption per dependent. »
          Arrondi : « Round to the nearest whole dollar by dropping amounts under 50 cents and increasing amounts from 50 to
          99 cents to the next higher dollar. » Le moteur n'arrondit pas.
       2. LE BAREME. Pages 19-20, « TABLES FOR PERCENTAGE METHOD OF KANSAS WITHHOLDING (For wages paid on and after July
          1, 2024) », « The wage amounts are after withholding allowances have been subtracted », TABLE 7 -- ANNUAL PAYROLL
          PERIOD : (a) SINGLE person (including Head of Household) : « $0 $3,605 : $0 ; $3,605 $26,605 : 5.2% of excess over
          $3,605 ; $26,605 : $1,196.00 plus 5.58% of excess over $26,605 » ; (b) MARRIED person : « $0 $8,240 : $0 ; $8,240
          $54,240 : 5.2% of excess over $8,240 ; $54,240 : $2,392.00 plus 5.58% of excess over $54,240 ». Recalcule :
          23 000 x 5,2 % = 1 196 ; 46 000 x 5,2 % = 2 392. Les tables par periode (hebdo, aux 2 semaines, 2 fois par mois,
          mensuel, quotidien) sont imprimees avec leurs propres seuils arrondis ; verif-retenue-ks.js recoupe les cellules
          (11 440) du bareme par tranches de salaire imprime (pages 21-40).
       3. LES TAUX 5,2 % / 5,58 % EN 2026. Notice 25-06 du Department of Revenue (« DECREASES OF INCOME AND PRIVILEGE TAX
          RATES - CONTINGENT ON REVENUE », 2 octobre 2025 ; lue dans la copie Wayback du 2026-05-08,
          https://web.archive.org/web/20260508122248/https://ksrevenue.gov/taxnotices/notice25-06.pdf), verbatim : « As a
          result of this certification, the Secretary of Revenue will not calculate and publish new income tax rates, and
          there will be no rate reduction for tax year 2026. » Notice 24-06 (17 juillet 2024, copie Wayback du 2026-02-26) :
          « the Department has updated the withholding tax tables to reflect the new tax rates, higher standard deduction, and
          higher personal exemption amount for tax years 2024, and all tax years thereafter. » Aucune notice 2026 sur la
          retenue n'a ete trouvee ; la page dit « the guide we read », jamais « Kansas did not change ».
       4. LES STATUTS DU SITE. single = 9 160 $ (une allocation) ; marriedJoint = 18 320 $ = K-4, case « Joint » (« If you are
          married and your spouse does not have income mark "Joint" ») ; la page chiffre l'ecart si le conjoint travaille
          (case « Single »). headOfHousehold = 11 480 $ = 9 160 $ + UNE allocation de 2 320 $ : le texte du guide (p. 6, « Individuals
          filing as Head of Household may claim an additional withholding allowance in the amount of $2,320 ») et la Notice 25-07
          (19 novembre 2025 : K.S.A. 79-32,121(b)(1), « an additional Kansas exemption of $2,320 for tax year 2024 and all tax years
          thereafter ») disent la meme chose. Le K-4 (ligne D : « Enter "2" if you will file head of household ») conduirait, dans les
          tables imprimees par tranches de salaire (premiere allocation 9 160 $, les suivantes 2 320 $ : ecart de 20 $ puis 5 $ a
          2 000 $ par quinzaine), a 13 800 $ : trois textes officiels contre une ligne de formulaire, le site retient la loi (la moins
          favorable au net) et la page chiffre l'autre lecture (129,46 $ par an de MOINS de retenue a 75 000 $). Le bareme du chef de
          famille est celui du celibataire (« SINGLE person (including Head of Household) »).
          Le K-4 compte aussi 1 allocation par personne a charge : NON modelise (le calculateur ne demande pas les personnes a
          charge), dit sur la page.
       5. 401(k) : « Kansas withholding on deferred compensation plans follows federal withholding rules. Contributions to a
          deferred compensation plan are generally not subject to withholding. » (p. 4) => base apres versement pretax, comme
          les autres Etats.
       6. PRIMES : « Kansas withholding on a supplemental wage payment is computed using the same method that you use at the
          federal level... If you state the supplemental wage separately and compute federal withholding as a percentage of the
          payment (usually 25%), then compute Kansas withholding at 5% of the gross payment. For example, Kansas withholding on a
          $1,000 bonus paid would be $50 ($1,000 X 5%). » (p. 8). NON modelise, dit.
       7. ASSURANCE CHOMAGE : K.S.A. 44-710(a) (https://ksrevisor.gov/statutes/chapters/ch44/044_007_0010.html, HTTP 200, lu le
          2026-10-20), verbatim : « Such contributions shall become due and be paid by each contributing employer to the secretary
          for the employment security fund ... and shall not be deducted, in whole or in part, from the wages of individuals in such
          employer's employ. » => pas d'employeePrograms.
       8. PAS DE CONGE PAYE NI D'ASSURANCE INVALIDITE D'ETAT TROUVES ; aucune taxe locale sur les salaires trouvee dans les
          documents lus (le guide KW-100 n'en decrit aucune) : « we found no », jamais « Kansas has no ». Le guide dit seulement
          que le Kansas ne connait pas de retenue sur interets et dividendes.
       9. NON MODELE : personnes a charge du K-4, ligne 5 (retenue supplementaire), exoneration (ligne 6), conjoint qui travaille
          (case « Single »), non-residents et residents qui travaillent dans un autre Etat, primes a 5 %, arrondi au dollar par paie.
       ----------------------------------------------------------------------- */
    kansas: {
      name: "Kansas",
      abbr: "KS",
      incomeTax: {
        hasIncomeTax: true,
        /* « withholding allowance amount » annuel : 9 160 (celibataire) ; 18 320 (« Joint » : deux exemptions de 9 160) ;
           chef de famille : 9 160 + UNE allocation de 2 320 = 11 480 (guide p. 6 et Notice 25-07 ; le K-4 ligne D dit « 2 », soit 13 800 : lecture non retenue, chiffree sur la page). */
        standardDeduction: {
          single: 9160,
          marriedJoint: 18320,
          headOfHousehold: 11480
        },
        /* TABLE 7 -- ANNUAL PAYROLL PERIOD. Celibataire (chef de famille inclus) : 0 % jusqu'a 3 605 $, 5,2 % jusqu'a
           26 605 $, 5,58 % au-dela. Marie : 0 % jusqu'a 8 240 $, 5,2 % jusqu'a 54 240 $, 5,58 % au-dela. */
        brackets: {
          single:          [[3605, 0], [26605, 0.052], [Infinity, 0.0558]],
          marriedJoint:    [[8240, 0], [54240, 0.052], [Infinity, 0.0558]],
          headOfHousehold: [[3605, 0], [26605, 0.052], [Infinity, 0.0558]]
        }
      }
    },

    /* =======================================================================
       CONNECTICUT  -  lu le 2026-10-20 (45e Etat). portal.ct.gov, cga.ct.gov, ctpaidleave.org : HTTP 200 a curl avec un
       User-Agent de navigateur ; tous les PDF telecharges et lus en PyMuPDF / pdftotext le 2026-10-20.
       -----------------------------------------------------------------------
       MOTEUR : UN mecanisme nouveau, stepAdjustments (ajoute le 2026-10-20, avec tests dans test-engine.js, miroir dans
       assets/calc-paycheck.js et .tooling/lib/paie.js). Le Connecticut ne connait pas de deduction standard : sa formule retranche une
       EXONERATION PERSONNELLE qui s'efface par marches de 1 000 $ (deductionByIncome, mecanisme existant, deja celui de l'Ohio), applique un
       bareme progressif (brackets, existant), puis AJOUTE deux montants lus par marches dans des tables (stepAdjustments.addBack = Table C,
       stepAdjustments.recapture = Table D) et MULTIPLIE par (1 - decimale de la Table E, stepAdjustments.credit). Chaque table est une liste
       de [borne haute INCLUSE, valeur] ; la derniere borne est Infinity (« and up »).
       -----------------------------------------------------------------------
       1. LA FORMULE. Connecticut Department of Revenue Services, « Withholding Calculation Rules, Effective January 1, 2026 », TPG-211
          (Rev. 12/25), https://portal.ct.gov/-/media/drs/forms/2025/wth/tpg-211_1225.pdf, 6 pages, lu le 2026-10-20. Verbatim : « The 2026
          withholding calculation rules and 2026 withholding tables are unchanged from 2025. » ; « Employers: Use either the withholding
          calculation rules or the withholding tables to determine the amount of tax to be withheld from the wages of employees. There is no
          percentage method available to determine Connecticut wage withholding. » Les 16 etapes : annualiser le salaire (periode x nombre de
          periodes) ; code de retenue (A, B, C, D ou F, CT-W4 ligne 1) ; exoneration (Table A) ; revenu imposable annualise = salaire annualise -
          exoneration (« If the annualized taxable income is equal to or less than zero, the initial withholding amount should equal zero ») ;
          impot initial (Table B) ; + recuperation de la tranche a 2 % (Table C, « 2% Tax Rate PhaseOut Add-Back ») ; + recuperation d'impot
          (Table D, « Tax Recapture ») ; x (1,00 - decimale de la Table E, « Personal Tax Credits ») ; / nombre de periodes ; + ligne 2 du CT-W4 ;
          - ligne 3 ; jamais negatif. Les tables A, C, D et E (codes A, B, C, D, F) sont extraites par .tooling/test/ct-tables-extract.py dans
          .tooling/sources/connecticut-tpg211-tables.json et recoupees contre les tables imprimees (verif-retenue-ct.js).
       2. LE BAREME (Table B, verbatim). Codes A, D, F : « Less than or equal to $10,000: 2.00% ; More than $10,000 ... $50,000: $200 plus 4.5% of
          the excess over $10,000 ; ... $100,000: $2,000 plus 5.5% ... over $50,000 ; ... $200,000: $4,750 plus 6.0% ; ... $250,000: $10,750 plus 6.5% ;
          ... $500,000: $14,000 plus 6.9% ; More than $500,000: $31,250 plus 6.99% ». Code B (chef de famille) : seuils 16 000 / 80 000 / 160 000 /
          320 000 / 400 000 / 800 000. Code C (couple en commun) : 20 000 / 100 000 / 200 000 / 400 000 / 500 000 / 1 000 000. Les bases se recoupent :
          10 000 x 2 % = 200 ; + 40 000 x 4,5 % = 2 000 ; + 50 000 x 5,5 % = 4 750 ; + 100 000 x 6 % = 10 750 ; + 50 000 x 6,5 % = 14 000 ;
          + 250 000 x 6,9 % = 31 250 (idem les deux autres). Les tranches sont donc les MEMES que des tranches marginales ordinaires.
       3. LES CODES DE RETENUE (Form CT-W4, Rev. 12/25, « Effective January 1, 2026 », https://portal.ct.gov/-/media/drs/forms/2026/wth/ct-w4_1225fillable.pdf,
          lu le 2026-10-20). Single : « My expected annual gross income is greater than $15,000. » = F ; Head of Household : « greater than $19,000 » = B ;
          Married Filing Jointly : « My spouse is not employed and our expected combined annual gross income is greater than $24,000. » = C ;
          « My spouse is employed and our expected combined annual gross income is greater than $24,000 and less than or equal to $100,500 » = A (les deux
          conjoints choisissent A et peuvent avoir besoin des « Supplemental Tables » de la page des tables) ; « I have significant nonwage income » = D (aucune
          exoneration, aucun credit) ; E = pas de retenue. Choix du site : single = F, marriedJoint = C (conjoint SANS emploi, meme choix que le Kansas, l'Iowa et
          le Missouri), headOfHousehold = B. Le code A (conjoint qui travaille ; marie separe), D, E, les lignes 2 et 3 et les tables supplementaires
          pour couples (https://portal.ct.gov/-/media/drs/forms/2025/wth/2026-supplemental-table.pdf, « Married Couples Filing Jointly - Effective January 1, 2026 »,
          « For married couples who both select Withholding Code "A" ... (combined income is $100,500 or less) ») : NON modelises, dits sur la page.
       4. LES TABLES IMPRIMEES. « State of Connecticut 2026 Withholding Tables (Effective January 1, 2026) », 8 pages, periodes hebdomadaire, toutes les deux semaines,
          deux fois par mois, mensuelle, https://portal.ct.gov/-/media/drs/forms/2025/wth/2026-withholding-tables.pdf, lue le 2026-10-20. Le PDF n'a pas de couche de
          texte (impression en vectoriel) : lu par OCR Windows (Windows.Media.Ocr) sur des PNG a 250 dpi ; les lignes dont l'OCR a lu proprement les bornes de salaire sont
          recoupees avec la formule, au milieu de chaque ligne (verif-retenue-ct.js, qui dit combien). Le milieu de ligne est la regle du DRS : 466 x 52 = 24 232 $, code A :
          exoneration 11 000, impot initial 345,44, credit 0,15 -> 293,62 / 52 = 5,65 $ = montant imprime pour la ligne 461-471.
       5. LES SALAIRES SOUMIS. Circular CT, Informational Publication 2026(1), https://portal.ct.gov/-/media/drs/publications/pubsip/2026/ip-2026-1.pdf, lue le 2026-10-20, p. 7 :
          « In general, all amounts that are wages and subject to federal withholding are also wages for Connecticut income tax withholding purposes. » => un 401(k)
          traditionnel, qui n'est pas du salaire pour la retenue federale, est hors assiette : base apres versement, comme les autres Etats. Sans CT-W4 :
          « you must withhold at a flat rate of 6.99%, without allowance for exemption » (non modelise). Primes versees avec le salaire : « the tax withheld should be
          determined as if the total of the supplemental and regular wages were a single payment for the regular payroll period. » (p. 12) ; primes versees a part : non modelise.
       6. CONGE PAYE (CT Paid Leave). CT Paid Leave Authority, https://www.ctpaidleave.org/how-ct-paid-leave-works/contributions, lue le 2026-10-20, verbatim :
          « The CT Paid Leave Board of Directors has voted to maintain the contribution rate at 0.5% for 2026. » ; « Employers deduct 0.5% from an employee's pay. » ;
          « Employees contribute until they reach the Social Security contribution limit. » ; « If you work for a covered employer in Connecticut, you are required to
          contribute 0.5% of your income up to the Social Security contribution limit. Individuals may not opt-out of CT Paid Leave. » ; page « Remit Contributions »
          (https://www.ctpaidleave.org/remit-contributions, lue le 2026-10-20) : « The contribution rate of one-half of one percent (0.5%) applies to an employee's total wages, up to
          the Social Security contribution and benefit base. » ; « Employers should exclude from the employees' total wages any benefits that are excluded for the purposes of
          calculating the employee's FICA taxable wage. » => base = salaire brut (le 401(k) n'est pas exclu de la FICA), plafond = base FICA 184 500 $ (meme valeur que
          fica.socialSecurity.wageBase ; un test egalise). Il n'y a pas de part employeur (« Employers deduct 0.5% »). Un employeur avec un plan prive approuve peut offrir autre chose : non modelise.
       7. CHOMAGE : Conn. Gen. Stat. § 31-225(a), https://www.cga.ct.gov/current/pub/chap_567.htm, lue le 2026-10-20, verbatim : « Each contributing employer who is subject to
          this chapter shall pay to the administrator contributions, which shall not be deducted or deductible from wages ». => pas d'employeePrograms pour le chomage.
       8. IMPOT LOCAL : aucun lu. La Circular CT et la TPG-211 ne decrivent que l'impot d'Etat : « we found no », jamais « Connecticut has no ».
       9. NON MODELE : code A (conjoint qui travaille ; marie separe), codes D et E, tables supplementaires pour couples, lignes 2 et 3 du CT-W4, retenue a 6,99 % sans CT-W4,
          primes versees a part, non-residents (CT-W4NA, convenience-of-the-employer rule), exoneration MSRRA, arrondi (le moteur n'arrondit pas ; les tables sont au cent).
       ----------------------------------------------------------------------- */
    connecticut: {
      name: "Connecticut",
      abbr: "CT",
      incomeTax: {
        hasIncomeTax: true,
        /* Table A - Personal Exemptions, par code : single = F, marriedJoint = C, headOfHousehold = B. Borne haute incluse. */
        deductionByIncome: [
          { upTo: 30000, amounts: { single: 15000, marriedJoint: 24000, headOfHousehold: 19000 } },
          { upTo: 31000, amounts: { single: 14000, marriedJoint: 24000, headOfHousehold: 19000 } },
          { upTo: 32000, amounts: { single: 13000, marriedJoint: 24000, headOfHousehold: 19000 } },
          { upTo: 33000, amounts: { single: 12000, marriedJoint: 24000, headOfHousehold: 19000 } },
          { upTo: 34000, amounts: { single: 11000, marriedJoint: 24000, headOfHousehold: 19000 } },
          { upTo: 35000, amounts: { single: 10000, marriedJoint: 24000, headOfHousehold: 19000 } },
          { upTo: 36000, amounts: { single: 9000, marriedJoint: 24000, headOfHousehold: 19000 } },
          { upTo: 37000, amounts: { single: 8000, marriedJoint: 24000, headOfHousehold: 19000 } },
          { upTo: 38000, amounts: { single: 7000, marriedJoint: 24000, headOfHousehold: 19000 } },
          { upTo: 39000, amounts: { single: 6000, marriedJoint: 24000, headOfHousehold: 18000 } },
          { upTo: 40000, amounts: { single: 5000, marriedJoint: 24000, headOfHousehold: 17000 } },
          { upTo: 41000, amounts: { single: 4000, marriedJoint: 24000, headOfHousehold: 16000 } },
          { upTo: 42000, amounts: { single: 3000, marriedJoint: 24000, headOfHousehold: 15000 } },
          { upTo: 43000, amounts: { single: 2000, marriedJoint: 24000, headOfHousehold: 14000 } },
          { upTo: 44000, amounts: { single: 1000, marriedJoint: 24000, headOfHousehold: 13000 } },
          { upTo: 45000, amounts: { single: 0, marriedJoint: 24000, headOfHousehold: 12000 } },
          { upTo: 46000, amounts: { single: 0, marriedJoint: 24000, headOfHousehold: 11000 } },
          { upTo: 47000, amounts: { single: 0, marriedJoint: 24000, headOfHousehold: 10000 } },
          { upTo: 48000, amounts: { single: 0, marriedJoint: 24000, headOfHousehold: 9000 } },
          { upTo: 49000, amounts: { single: 0, marriedJoint: 23000, headOfHousehold: 8000 } },
          { upTo: 50000, amounts: { single: 0, marriedJoint: 22000, headOfHousehold: 7000 } },
          { upTo: 51000, amounts: { single: 0, marriedJoint: 21000, headOfHousehold: 6000 } },
          { upTo: 52000, amounts: { single: 0, marriedJoint: 20000, headOfHousehold: 5000 } },
          { upTo: 53000, amounts: { single: 0, marriedJoint: 19000, headOfHousehold: 4000 } },
          { upTo: 54000, amounts: { single: 0, marriedJoint: 18000, headOfHousehold: 3000 } },
          { upTo: 55000, amounts: { single: 0, marriedJoint: 17000, headOfHousehold: 2000 } },
          { upTo: 56000, amounts: { single: 0, marriedJoint: 16000, headOfHousehold: 1000 } },
          { upTo: 57000, amounts: { single: 0, marriedJoint: 15000, headOfHousehold: 0 } },
          { upTo: 58000, amounts: { single: 0, marriedJoint: 14000, headOfHousehold: 0 } },
          { upTo: 59000, amounts: { single: 0, marriedJoint: 13000, headOfHousehold: 0 } },
          { upTo: 60000, amounts: { single: 0, marriedJoint: 12000, headOfHousehold: 0 } },
          { upTo: 61000, amounts: { single: 0, marriedJoint: 11000, headOfHousehold: 0 } },
          { upTo: 62000, amounts: { single: 0, marriedJoint: 10000, headOfHousehold: 0 } },
          { upTo: 63000, amounts: { single: 0, marriedJoint: 9000, headOfHousehold: 0 } },
          { upTo: 64000, amounts: { single: 0, marriedJoint: 8000, headOfHousehold: 0 } },
          { upTo: 65000, amounts: { single: 0, marriedJoint: 7000, headOfHousehold: 0 } },
          { upTo: 66000, amounts: { single: 0, marriedJoint: 6000, headOfHousehold: 0 } },
          { upTo: 67000, amounts: { single: 0, marriedJoint: 5000, headOfHousehold: 0 } },
          { upTo: 68000, amounts: { single: 0, marriedJoint: 4000, headOfHousehold: 0 } },
          { upTo: 69000, amounts: { single: 0, marriedJoint: 3000, headOfHousehold: 0 } },
          { upTo: 70000, amounts: { single: 0, marriedJoint: 2000, headOfHousehold: 0 } },
          { upTo: 71000, amounts: { single: 0, marriedJoint: 1000, headOfHousehold: 0 } },
          { upTo: null, amounts: { single: 0, marriedJoint: 0, headOfHousehold: 0 } }
        ],
        /* Table B - Initial Tax Calculation : codes A/D/F (single), C (marriedJoint), B (headOfHousehold). */
        brackets: {
          single:          [[10000, 0.02], [50000, 0.045], [100000, 0.055], [200000, 0.06], [250000, 0.065], [500000, 0.069], [Infinity, 0.0699]],
          marriedJoint:    [[20000, 0.02], [100000, 0.045], [200000, 0.055], [400000, 0.06], [500000, 0.065], [1000000, 0.069], [Infinity, 0.0699]],
          headOfHousehold: [[16000, 0.02], [80000, 0.045], [160000, 0.055], [320000, 0.06], [400000, 0.065], [800000, 0.069], [Infinity, 0.0699]]
        },
        /* Tables C (addBack), D (recapture) et E (credit, decimale) : [borne haute incluse, valeur] par statut du site. */
        stepAdjustments: {
          addBack: {
            single: [[56500, 0], [61500, 25], [66500, 50], [71500, 75], [76500, 100], [81500, 125], [86500, 150], [91500, 175], [96500, 200], [101500, 225], [Infinity, 250]],
            marriedJoint: [[100500, 0], [105500, 50], [110500, 100], [115500, 150], [120500, 200], [125500, 250], [130500, 300], [135500, 350], [140500, 400], [145500, 450], [Infinity, 500]],
            headOfHousehold: [[78500, 0], [82500, 40], [86500, 80], [90500, 120], [94500, 160], [98500, 200], [102500, 240], [106500, 280], [110500, 320], [114500, 360], [Infinity, 400]]
          },
          recapture: {
            single: [[105000, 0], [110000, 25], [115000, 50], [120000, 75], [125000, 100], [130000, 125], [135000, 150], [140000, 175], [145000, 200], [150000, 225], [200000, 250], [205000, 340], [210000, 430], [215000, 520], [220000, 610], [225000, 700], [230000, 790], [235000, 880], [240000, 970], [245000, 1060], [250000, 1150], [255000, 1240], [260000, 1330], [265000, 1420], [270000, 1510], [275000, 1600], [280000, 1690], [285000, 1780], [290000, 1870], [295000, 1960], [300000, 2050], [305000, 2140], [310000, 2230], [315000, 2320], [320000, 2410], [325000, 2500], [330000, 2590], [335000, 2680], [340000, 2770], [345000, 2860], [500000, 2950], [505000, 3000], [510000, 3050], [515000, 3100], [520000, 3150], [525000, 3200], [530000, 3250], [535000, 3300], [540000, 3350], [Infinity, 3400]],
            marriedJoint: [[210000, 0], [220000, 50], [230000, 100], [240000, 150], [250000, 200], [260000, 250], [270000, 300], [280000, 350], [290000, 400], [300000, 450], [400000, 500], [410000, 680], [420000, 860], [430000, 1040], [440000, 1220], [450000, 1400], [460000, 1580], [470000, 1760], [480000, 1940], [490000, 2120], [500000, 2300], [510000, 2480], [520000, 2660], [530000, 2840], [540000, 3020], [550000, 3200], [560000, 3380], [570000, 3560], [580000, 3740], [590000, 3920], [600000, 4100], [610000, 4280], [620000, 4460], [630000, 4640], [640000, 4820], [650000, 5000], [660000, 5180], [670000, 5360], [680000, 5540], [690000, 5720], [1000000, 5900], [1010000, 6000], [1020000, 6100], [1030000, 6200], [1040000, 6300], [1050000, 6400], [1060000, 6500], [1070000, 6600], [1080000, 6700], [Infinity, 6800]],
            headOfHousehold: [[168000, 0], [176000, 40], [184000, 80], [192000, 120], [200000, 160], [208000, 200], [216000, 240], [224000, 280], [232000, 320], [240000, 360], [320000, 400], [328000, 540], [336000, 680], [344000, 820], [352000, 960], [360000, 1100], [368000, 1240], [376000, 1380], [384000, 1520], [392000, 1660], [400000, 1800], [408000, 1940], [416000, 2080], [424000, 2220], [432000, 2360], [440000, 2500], [448000, 2640], [456000, 2780], [464000, 2920], [472000, 3060], [480000, 3200], [488000, 3340], [496000, 3480], [504000, 3620], [512000, 3760], [520000, 3900], [528000, 4040], [536000, 4180], [544000, 4320], [552000, 4460], [800000, 4600], [808000, 4680], [816000, 4760], [824000, 4840], [832000, 4920], [840000, 5000], [848000, 5080], [856000, 5160], [864000, 5240], [Infinity, 5320]]
          },
          credit: {
            single: [[18800, 0.75], [19300, 0.7], [19800, 0.65], [20300, 0.6], [20800, 0.55], [21300, 0.5], [21800, 0.45], [22300, 0.4], [25000, 0.35], [25500, 0.3], [26000, 0.25], [26500, 0.2], [31300, 0.15], [31800, 0.14], [32300, 0.13], [32800, 0.12], [33300, 0.11], [60000, 0.1], [60500, 0.09], [61000, 0.08], [61500, 0.07], [62000, 0.06], [62500, 0.05], [63000, 0.04], [63500, 0.03], [64000, 0.02], [64500, 0.01], [Infinity, 0]],
            marriedJoint: [[30000, 0.75], [30500, 0.7], [31000, 0.65], [31500, 0.6], [32000, 0.55], [32500, 0.5], [33000, 0.45], [33500, 0.4], [40000, 0.35], [40500, 0.3], [41000, 0.25], [41500, 0.2], [50000, 0.15], [50500, 0.14], [51000, 0.13], [51500, 0.12], [52000, 0.11], [96000, 0.1], [96500, 0.09], [97000, 0.08], [97500, 0.07], [98000, 0.06], [98500, 0.05], [99000, 0.04], [99500, 0.03], [100000, 0.02], [100500, 0.01], [Infinity, 0]],
            headOfHousehold: [[24000, 0.75], [24500, 0.7], [25000, 0.65], [25500, 0.6], [26000, 0.55], [26500, 0.5], [27000, 0.45], [27500, 0.4], [34000, 0.35], [34500, 0.3], [35000, 0.25], [35500, 0.2], [44000, 0.15], [44500, 0.14], [45000, 0.13], [45500, 0.12], [46000, 0.11], [74000, 0.1], [74500, 0.09], [75000, 0.08], [75500, 0.07], [76000, 0.06], [76500, 0.05], [77000, 0.04], [77500, 0.03], [78000, 0.02], [78500, 0.01], [Infinity, 0]]
          }
        }
      },
      employeePrograms: [
        { label: "CT Paid Leave (0.50%)", rate: 0.005, wageCap: 184500 }
      ]
    },

    /* =======================================================================
       VERMONT  -  lu le 2026-10-20 (46e Etat). tax.vermont.gov repond en direct (HTTP 200) : source principale lue sur le site de
       l'agence, PDF telecharge et recoupe octet par octet avec la copie lue par un premier agent (cmp : identique).
       Moteur : AUCUN mecanisme nouveau. Meme forme que le Kansas : montant deduit par statut (allocations du W-4VT) + bareme
       par statut dont la premiere tranche est a 0 %. Ici 4 taux (3,35 / 6,6 / 7,6 / 8,75 %).
       SEMrush : aucune ligne propre relue pour « vermont paycheck calculator » (a mesurer, non invente).
       -----------------------------------------------------------------------
       1. LA FORMULE. Vermont Department of Taxes, « 2026 Income Tax Withholding Instructions, Tables, and Charts », GB-1210-2026,
          https://tax.vermont.gov/sites/tax/files/documents/GB-1210-2026.pdf (HTTP 200, pdftotext -layout le 2026-10-20 ;
          page de garde : « EFFECTIVE JANUARY 1, 2026 - EXPIRES DECEMBER 31, 2026 »). Page 3 : « The Vermont Income Tax Withholding is
          calculated similarly to the federal withholding by using the Vermont withholding tables or wage bracket charts. The filing
          status, number of withholding allowances, and any extra withholding for each pay period are determined from the employee's
          Form W-4VT ». Tables : « *use wages after subtracting withholding allowances (one withholding allowance equals $5400.00) »
          (annuel) ; 103,85 $ par semaine, 207,69 $ aux 2 semaines, 225,00 $ deux fois par mois, 450,00 $ par mois, 1 350,00 $ par trimestre,
          20,77 $ par jour. Exemple imprime (p. 6) : 1 800 $ par semaine, marie, 2 allocations -> 1 592,30 $ -> 45,77 $.
       2. LE BAREME. Meme document, p. 5, « ANNUAL PAYROLLS » (pdftotext) : SINGLE : « $0 $3,925 : $0 of amount over ; 3,925 54,675 :
          0 + 3.35% $3,925 ; 54,675 126,775 : 1,700.13 + 6.60% 54,675 ; 126,775 260,225 : 6,458.73 + 7.60% 126,775 ; 260,225 - :
          16,600.93 + 8.75% 260,225 » ; MARRIED : « $0 $11,775 ; 11,775 96,475 : 0 + 3.35% ; 96,475 216,525 : 2,837.45 + 6.60% ;
          216,525 323,825 : 10,760.75 + 7.60% ; 323,825 - : 18,915.55 + 8.75% ». Recalcule : 50 750 x 3,35 % = 1 700,125 ; + 72 100 x
          6,6 % = 6 458,725 ; + 133 450 x 7,6 % = 16 600,925 ; marie : 84 700 x 3,35 % = 2 837,45 ; + 120 050 x 6,6 % = 10 760,75 ;
          + 107 300 x 7,6 % = 18 915,55. « Civil union partners use Married table ». Les tables par periode sont imprimees avec leurs
          propres seuils arrondis ; verif-retenue-vt.js recoupe les montants imprimes et les cellules des grilles par tranches.
       3. LES STATUTS DU SITE (W-4VT, formulaire Rev. 12/18, publie par l'agence, lu le 2026-10-20 ; le formulaire n'est pas date 2026).
          Feuille des allocations : « 1. Enter "1" for yourself if no one can claim you as a dependent. 2. Enter "1" if you are filing
          jointly and your spouse does not work. 3. ... dependents ... 4. Enter "1" if you plan to file as "head of household". »
          single = 1 allocation = 5 400 $ ; marriedJoint = 1 + 1 (conjoint sans emploi) = 2 = 10 800 $ ; headOfHousehold = 1 + 1 (ligne 4)
          = 2 = 10 800 $, sur le BAREME CELIBATAIRE (la case de statut du W-4VT est « Single » ; il n'y a pas de case chef de famille).
          Les personnes a charge (ligne 3, 5 400 $ chacune) ne sont pas demandees par le calculateur : NON modelise, dit, chiffre.
          Conjoint qui travaille (1 allocation, bareme marie) et case « Married, but withhold at higher single rate » : NON modelises, dits.
       4. 401(k) : le guide ne decrit pas de regle propre ; la retenue d'Etat suit la retenue federale (« calculated similarly to the
          federal withholding »). Le calculateur retire le 401(k) avant l'impot d'Etat, comme pour les autres Etats : dit.
       5. CHILD CARE CONTRIBUTION (CCC). Guide p. 4 : « Employers must pay a 0.44% payroll tax, the Child Care Contribution (CCC), on
          their employees' wages paid on or after July 1, 2024 ». Page tax.vermont.gov/business/child-care-contribution (HTTP 200,
          2026-10-20) : « An employer may choose to deduct and withhold a maximum of 25 percent of the required contribution (i.e.,
          0.11%) from employee wages. » ; GB-1326 : « The employer may choose to withhold a smaller portion from employee wages or choose
          not to withhold any amount from employees. There is no requirement for employers to withhold the same amount from every
          employee. » => NON modelise (l'employeur choisit, rien n'est exige) ; la page chiffre le plafond : 0,11 % de 75 000 $ = 82,50 $.
       6. CONGE FAMILIAL : pas de programme obligatoire trouve. governor.vermont.gov/vtfmli (2026-10-20) : « a voluntary paid family
          and medical leave program » ; cotisations « fully paid by the employer, split between the employer and employees » ou « by the
          employees as a voluntary benefit » ; employeurs de 2 salaries ou plus « will have the opportunity to design a plan ». =>
          pas d'employeePrograms ; la page dit « we found none ».
       7. ASSURANCE CHOMAGE : non lue dans une source de l'Etat -> la page ne l'affirme pas ; elle dit seulement que le guide de retenue
          n'en decrit aucune a la charge du salarie.
       8. TAXES LOCALES : aucune trouvee dans le guide GB-1210-2026 : « we found no », jamais « Vermont has no ».
       9. NON MODELE : personnes a charge, conjoint qui travaille, « higher single rate », ligne 6 (retenue supplementaire), exoneration
          (« Exempt »), non-residents et residents qui travaillent hors de l'Etat (ratio d'heures), primes (non periodiques : 30 % de la
          retenue federale, guide p. 4), arrondi par paie.
       ----------------------------------------------------------------------- */
    vermont: {
      name: "Vermont",
      abbr: "VT",
      incomeTax: {
        hasIncomeTax: true,
        /* Allocations annuelles du W-4VT (5 400 $ chacune) : 1 (celibataire) ; 2 (marie, conjoint sans emploi : ligne 1 + ligne 2) ;
           2 (chef de famille : ligne 1 + ligne 4). */
        standardDeduction: {
          single: 5400,
          marriedJoint: 10800,
          headOfHousehold: 10800
        },
        /* ANNUAL PAYROLLS, GB-1210-2026. Le chef de famille suit le bareme celibataire (case « Single » du W-4VT). */
        brackets: {
          single:          [[3925, 0], [54675, 0.0335], [126775, 0.066], [260225, 0.076], [Infinity, 0.0875]],
          marriedJoint:    [[11775, 0], [96475, 0.0335], [216525, 0.066], [323825, 0.076], [Infinity, 0.0875]],
          headOfHousehold: [[3925, 0], [54675, 0.0335], [126775, 0.066], [260225, 0.076], [Infinity, 0.0875]]
        }
      }
    },

    /* =======================================================================
       SOUTH CAROLINA  -  lu le 2026-10-20 (47e Etat). dor.sc.gov repond en direct (HTTP 200) ; dew.sc.gov bloque cette machine (HTTP 403
       CloudFront « configured to block access from your country ») : la regle sur le chomage est lue dans le CODE de l'Etat.
       DIAGNOSTIC DU « MOTEUR NON SUPPORTE » (reporte le 17/09). La raison alors notee - la « South Carolina Income Adjusted Deduction »
       (SCIAD, degressive selon l'AGI) - concerne la DECLARATION ANNUELLE (SC Information Letter #26-20, 31/08/2026), PAS la retenue.
       La formule de retenue du SCDOR (WH-1603F) n'utilise ni l'AGI ni la SCIAD. Le seul mecanisme manquant au moteur etait une deduction
       standard en POURCENTAGE du salaire, PLAFONNEE : champ percentDeduction {rate, cap}, ajoute le 2026-10-20 (calc-paycheck.js,
       lib/paie.js, test-engine).
       -----------------------------------------------------------------------
       1. LA FORMULE. SC Department of Revenue, « FORMULA FOR COMPUTING SOUTH CAROLINA 2026 WITHHOLDING TAX », WH-1603F (Rev. 11/4/25),
          https://dor.sc.gov/sites/dor/files/forms/WH1603F_2026.pdf (HTTP 200, Last-Modified 2025-11-05, pdftotext -layout le 2026-10-20) :
          « Deduct from gross wages: Personal Allowance $0 if zero allowances claimed OR $5,000 per personal allowance claimed AND Standard
          Deduction $0 if zero allowances claimed OR 10% of gross wages if claiming one or more allowances, up to $7,500 total ». Bareme
          (methode par soustraction) : « $0 - $3,640 : 0% ; $3,640 - $18,230 : 3%, then subtract $109.20 ; $18,230 and above : 6%, then
          subtract $656.10 » ; methode par addition : « Subtract $3,640, multiply by 3% ; Subtract $18,230, multiply by 6.0%, then add
          $437.70 ». Un seul bareme, pour tous les statuts. Exemple imprime : 750 $ par semaine, 3 allocations -> 39 000 - 15 000 - 3 900 =
          20 100 -> 549,90 $ par an -> 10,58 $ par semaine. Constantes par periode imprimees (hebdomadaire : 96,15 / 144,23 / 8,42).
          Le meme jour la page dor.sc.gov/tax/withholding liste « 2026 Withholding Tax Tables, 2026 SC Withholding Tax Formula, 2026 SC W-4 » ;
          SCDOR News 2025-11-06 : « Employers and payroll providers should begin using both the 2026 Withholding Tables and the 2026 SC W-4
          on January 1, 2026. » TABLES IMPRIMEES : WH-1603 (Rev. 10/30/25) https://dor.sc.gov/sites/dor/files/forms/WH1603_2026.pdf, tables
          quotidienne, hebdomadaire, toutes les deux semaines, deux fois par mois, mensuelle, 0 a 10 allocations ; verif-retenue-sc.js.
       2. ACT 110 DE 2026 (SC Information Letter #26-20, 31/08/2026, https://dor.sc.gov/sites/dor/files/policies/IL26-20.pdf, lu le
          2026-10-20) : « The Governor signed Act 110 of 2026 into law on March 30, 2026 » ; pour les annees d'imposition commencant apres
          2025, impot de 1,99 % jusqu'a 29 999 $ puis « (5.21% times taxable income) minus $966 » ; « 7. Adjusts withholding tables to reflect
          tax changes » ; section Withholding Tables : « The SCDOR will consult with the Revenue and Fiscal Affairs Office to adjust the income
          tax withholding tables to reflect the income tax changes. Adjustments to withholding tables must be made in accordance with fiscal
          responsibility. » Au 2026-10-20 le SCDOR n'a PAS publie de formule ou de tables modifiees : WH-1603F et WH-1603 portent toujours
          les dates de novembre 2025 (en-tetes HTTP Last-Modified du 2025-11-05). Le site chiffre donc la formule PUBLIEE (celle que
          l'employeur doit appliquer aujourd'hui) et DIT sur la page que l'impot de la declaration suit d'autres taux. A RELIRE si le SCDOR
          publie une formule revisee : le chiffre de cette page changera alors.
       3. LES STATUTS DU SITE (SC W-4, Rev. 12/5/25, https://dor.sc.gov/sites/dor/files/forms/SCW4_2026.pdf, lu le 2026-10-20). Feuille
          « Personal Allowances Worksheet » : « A Enter 1 for yourself ; B Enter 1 if you will file as married filing jointly ; C Enter 1 if
          you will file as head of household ; D Enter 1 if: You are single, or married filing separately, and have only one job; or You are
          married filing jointly, have only one job, and your spouse doesn't work ; E Dependents ; F Dependents under the age of 6 ».
          Le site : single = A + D = 2 allocations (10 000 $) ; marriedJoint = A + B + D = 3 (15 000 $) ; headOfHousehold = A + C + D = 3
          (15 000 $) ; LECTURE A NOUS : la ligne D ne nomme pas le chef de famille, on le compte comme « single » (celibataire sans conjoint) ;
          dit sur la page. Dependants (E, F), second emploi / conjoint qui travaille (D vide), case « Married, but withhold at higher Single
          rate » : NON modelises, dits. La formule est la meme pour tous les statuts : seul le nombre d'allocations change.
       4. 401(k) : le formulaire dit « gross wages » ; le calculateur retire le 401(k) avant l'impot d'Etat, comme pour les autres Etats :
          hypothese dite sur la page.
       5. CHOMAGE (SUI) : S.C. Code Ann. § 41-31-310 (https://scstatehouse.gov/code/t41c031.php, lu le 2026-10-20) : « Contributions shall
          become due and be paid by each employer to the department for the fund ... and shall not be deducted, in whole or in part, from the
          wages of the employer's employees. » -> aucune retenue salariale : pas d'employeePrograms.
       6. CONGE FAMILIAL / INVALIDITE : aucun programme obligatoire d'Etat trouve (aucun n'est mentionne par le SCDOR ni par le formulaire) ;
          la page dit « we found none », jamais « South Carolina has no ».
       7. TAXES LOCALES : aucun impot local sur le revenu trouve dans le formulaire, la formule ni les pages du SCDOR sur la retenue ; la
          page dit « we found no », jamais « has no ».
       8. NON MODELE : Act 110 (formule non encore revisee), dependants, second emploi, « higher Single rate », ligne 6, exoneration, primes,
          non-residents, arrondi par paie.
       ----------------------------------------------------------------------- */
    "south-carolina": {
      name: "South Carolina",
      abbr: "SC",
      incomeTax: {
        hasIncomeTax: true,
        /* Allocations annuelles : 5 000 $ chacune, 2 / 3 / 3 allocations (SC W-4 lignes A + D ; A + B + D ; A + C + D). */
        standardDeduction: {
          single: 10000,
          marriedJoint: 15000,
          headOfHousehold: 15000
        },
        /* Deduction standard de la formule : 10 % du salaire, plafond 7 500 $ (WH-1603F 2026), des qu'il y a une allocation. */
        percentDeduction: { rate: 0.10, cap: 7500 },
        /* Un seul bareme pour tous les statuts : 0 % jusqu'a 3 640 $, 3 % jusqu'a 18 230 $, 6 % au-dela (WH-1603F 2026). */
        brackets: {
          single:          [[3640, 0], [18230, 0.03], [Infinity, 0.06]],
          marriedJoint:    [[3640, 0], [18230, 0.03], [Infinity, 0.06]],
          headOfHousehold: [[3640, 0], [18230, 0.03], [Infinity, 0.06]]
        }
      }
    },

    /* =======================================================================
       MAINE  -  lu le 2026-10-21 (48e Etat). www.maine.gov repond en direct (HTTP 200) avec un en-tete User-Agent de navigateur (sans lui :
       HTTP 403 CloudFront) ; les documents lus sont ceux de l'agence, aucune source tierce n'est utilisee pour un chiffre.
       DIAGNOSTIC DU « MOTEUR NON SUPPORTE » (reporte le 17/09 : « abattement degressif selon l'AGI »). La degressivite dont parlait la note
       est celle de la deduction standard de la DECLARATION ; la formule de RETENUE, elle, est une deduction standard degressive selon le
       SALAIRE ANNUALISE (pas l'AGI), lineaire, qu'exprime deja `slidingDeduction` (Wisconsin) + `personalExemption` (allocations du W-4ME).
       AUCUN mecanisme nouveau au moteur : seulement des donnees. Le surcharge de 2 % au-dela de 1 000 000 $ (celibataire) / 1 500 000 $
       (marie) est une tranche de plus du bareme.
       -----------------------------------------------------------------------
       1. LA FORMULE. Maine Revenue Services, « 2026 Withholding Tables for Individual Income Tax », « REVISED - to reflect the increased Maine
          standard deduction amounts and the new income tax surcharge », pied de page « Revised: August 2026 »,
          https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/26_wh_tab_instr_August2026.pdf (HTTP 200, Last-Modified
          Thu, 13 Aug 2026 19:27:34 GMT, pdftotext -layout le 2026-10-21 ; lien depuis www.maine.gov/revenue/tax-return-forms/employment-tax-returns-2026).
          « Maine Income Tax Withholding -- Percentage Method -- 2026 » : « Step 1 Convert total wages to annualized wage amount. Multiply by the
          payroll frequency: 52 for weekly, 26 for biweekly, 24 for semimonthly, 12 for monthly, 260 for daily » ; « Step 2 Multiply the number of
          withholding allowances the employee claims by $5,300. » ; « Step 3 ... If the annualized wage amount ... is $102,250 or less for a single
          taxpayer, the Maine standard deduction amount for withholding purposes is $12,850. If the annualized income ... is $204,550 or less for a
          married taxpayer, ... $28,550. If the annualized wage amount ... is $177,250 or more for a single taxpayer or $354,550 or more for a married
          taxpayer, the Maine standard deduction amount is $0. If ... between $102,250 and $177,250 for a single taxpayer or between $204,550 and
          $354,550 for a married taxpayer, calculate ... Single : $12,850*($177,250 - Amount from Step 1) / $75,000 ; Married : $28,550*($354,550 -
          Amount from Step 1) / $150,000 ; *Round to 4 decimals » ; « Step 4 Subtract the results from Steps 2 and 3 from the annualized wage amount ...
          to compute the annualized income. Step 5 Compute the annualized withholding amount using the withholding rate schedules ... Step 6 Divide ...
          by the payroll frequency ... and round to the nearest dollar. » Bareme celibataire : « Less than $27,400 : 5.80% of income ; $27,400 but less
          than $64,850 : $1,589 plus 6.75% of excess over $27,400 ; $64,850 or more (1) : $4,117 plus 7.15% of excess over $64,850 » ; marie :
          « Less than $54,850 : 5.80% ; $54,850 but less than $129,750 : $3,181 plus 6.75% of excess over $54,850 ; $129,750 or more (1) : $8,237 plus
          7.15% of excess over $129,750 ». « Note (1): Income Tax Surcharge: For tax years beginning on or after January 1, 2026, the tax calculated
          above is increased by a surcharge of 2% on the portion of the taxpayer's annualized income greater than $1,000,000 for single taxpayers, or
          $1,500,000 for married taxpayers. » Recalcule : 27 400 x 5,8 % = 1 589,20 ; + 37 450 x 6,75 % = 4 117,075 ; marie 54 850 x 5,8 % = 3 181,30 ;
          + 74 900 x 6,75 % = 8 237,05. Exemples imprimes : (2) 1 000 $ par semaine, celibataire, 2 allocations -> 32 $ ; (3) 4 500 $ par semaine, marie,
          2 allocations -> 256 $ (deduction standard 22 945 $ ; recalculee : 28 550 x 120 550 / 150 000 = 22 944,68 ; le livret arrondit a l'unite).
       2. LES GRILLES IMPRIMEES NE SUIVENT PAS CETTE REVISION. Les grilles par tranches de salaire du MEME document (pages 9-18, 10 grilles :
          hebdomadaire, toutes les deux semaines, deux fois par mois, mensuelle, quotidienne, celibataire et marie, 0 a 10 allocations) sont
          reproduites a la cellule pres par la formule avec la deduction standard d'AVANT la revision (12 450 $ celibataire, 27 750 $ marie) et le HAUT
          de chaque tranche de salaire ; avec 12 850 $ / 28 550 $ et le milieu de tranche, la plupart des cellules different d'un a deux dollars.
          La page chiffre la METHODE EN POURCENTAGE (celle dont le texte est « revised » et qui porte 12 850 $ / 28 550 $) et DIT que les grilles
          imprimees donnent un peu plus. Voir verif-retenue-me.js.
       3. LES STATUTS DU SITE (W-4ME, https://www.maine.gov/revenue/sites/maine.gov.revenue/files/inline-files/26_form_w-4me_fillable.pdf, HTTP 200,
          Last-Modified 2026-01-27, lu le 2026-10-21). Ligne 3 : « Single or Head of Household » / « Married » / « Married, but withholding at higher
          single rate ». Feuille « Personal Allowances Worksheet » : « A. Enter "1" for yourself if no one else can claim you as a dependent. B.
          Enter "1" for your spouse if you will file as married filing jointly. You may choose to enter "0" if you are married and have either a working
          spouse or more than one job. C. Enter "1" if you will be filing as Head of Household. D. Enter the number of children and dependents eligible
          for the federal child tax credit or the federal credit for other dependents. E. Add lines A through D. » Le site : single = A = 1 allocation
          (5 300 $) ; marriedJoint = A + B = 2 (10 600 $, bareme marie) ; headOfHousehold = A + C = 2 (10 600 $) ET BAREME CELIBATAIRE : la case de
          statut du formulaire regroupe « Single or Head of Household ». Dependants (ligne D), conjoint qui travaille (B = 0), case « higher single
          rate » : NON modelises, dits.
       4. 401(k) : le livret dit « total wages » ; il precise « Do not reduce the amount of Maine withholding by any federal deduction amounts claimed
          on federal Form W-4, Step 4(b) ». Le calculateur retire le 401(k) avant l'impot d'Etat, comme pour les autres Etats : hypothese dite sur la page.
       5. CONGE FAMILIAL ET MEDICAL (Maine Paid Family and Medical Leave) : retenue SALARIALE, plafond 0,5 % des salaires. Maine Department of Labor,
          FAQ employeurs (https://www.maine.gov/paidleave/docs/2026/employers/faq/employerFAQenglish.pdf, HTTP 200, Last-Modified 2026-09-04, datee
          « July 2026 », lue le 2026-10-21), question 4 : « For calendar years 2025-2027, the joint contribution rate for employers and employees is set
          at either 0.5 or 1 percent of wages based on the size of the employer. No more than 0.5 percent can come from the employee. Employers with 15
          or more employees will contribute 1 percent of wages and may deduct up to half of the contribution from the employees' wages. Employers with
          less than 15 employees will contribute 0.5 percent of wages and may deduct the entire amount from the employees' wages. » Question 5 : prime
          calculee « to exclude amounts above the annual base limit set by the U.S. Social Security Administration » (184 500 $ en 2026). Question 3 :
          « benefits are scheduled to begin on May 1, 2026 ». Question 9 : primes calculees « before federal income tax, state income tax, and Social
          Security and Medicare taxes are deducted ». « What Employers Need to Know: Premiums & Counting Employees »
          (https://www.maine.gov/paidleave/docs/2026/employers/WhatEmployersNeedtoKnowPremiumsandCountingEmployees.pdf, Last-Modified 2026-10-05) : « You
          may withhold up to 0.5% of your employees' wages ». C'est une retenue FACULTATIVE jusqu'a 0,5 % (l'employeur « may deduct ») : le calculateur
          applique le MAXIMUM de 0,5 % sur le salaire jusqu'a 184 500 $, comme pour le Connecticut ; dit sur la page, ainsi que le fait que l'employeur decide.
       6. CHOMAGE : 26 M.R.S. § 1221, sous-section 1 (https://legislature.maine.gov/statutes/26/title26sec1221.html, HTTP 200, lu le 2026-10-21) :
          « These contributions become due and must be paid by each employer to the bureau for the fund ... and may not be deducted, in whole or in
          part, from the wages of the employees. » -> aucune retenue salariale.
       7. TAXES LOCALES : aucune trouvee dans le livret de retenue, le W-4ME ni les pages de retenue de Maine Revenue Services ; la page dit « we
          found no », jamais « Maine has no ».
       8. NON MODELE : dependants (ligne D), conjoint qui travaille, « higher single rate », ligne 5 (retenue supplementaire), exonerations de la
          ligne 6, primes versees a part (taux forfaitaire de 5 %, livret), non-residents, arrondi a l'unite par paie.
       ----------------------------------------------------------------------- */
    maine: {
      name: "Maine",
      abbr: "ME",
      incomeTax: {
        hasIncomeTax: true,
        /* Deduction standard de la formule de retenue (Step 3) : 12 850 $ (celibataire) jusqu'a 102 250 $ de salaire annualise, nulle a partir de
           177 250 $, lineaire entre les deux : 12 850 x (177 250 - salaire) / 75 000 = 12 850 - (12 850 / 75 000) x (salaire - 102 250). Marie :
           28 550 $ jusqu'a 204 550 $, nulle a partir de 354 550 $, pente 28 550 / 150 000. Le chef de famille suit le celibataire (case unique
           « Single or Head of Household » du W-4ME). */
        slidingDeduction: {
          single: [
            { upTo: 102250, amount: 12850 },
            { upTo: 177250, from: 102250, base: 12850, rate: 12850 / 75000 },
            { upTo: null, amount: 0 }
          ],
          marriedJoint: [
            { upTo: 204550, amount: 28550 },
            { upTo: 354550, from: 204550, base: 28550, rate: 28550 / 150000 },
            { upTo: null, amount: 0 }
          ],
          headOfHousehold: [
            { upTo: 102250, amount: 12850 },
            { upTo: 177250, from: 102250, base: 12850, rate: 12850 / 75000 },
            { upTo: null, amount: 0 }
          ]
        },
        /* Allocations du W-4ME (5 300 $ chacune) : 1 (celibataire : ligne A) ; 2 (marie : A + B) ; 2 (chef de famille : A + C). */
        personalExemption: {
          single: 5300,
          marriedJoint: 10600,
          headOfHousehold: 10600
        },
        /* Bareme annuel de la methode en pourcentage, sur le revenu annualise apres allocations et deduction standard. La derniere tranche
           (9,15 %) est le taux de 7,15 % plus le surcharge de 2 % de la Note (1), au-dela de 1 000 000 $ (celibataire) / 1 500 000 $ (marie). */
        brackets: {
          single:          [[27400, 0.058], [64850, 0.0675], [1000000, 0.0715], [Infinity, 0.0915]],
          marriedJoint:    [[54850, 0.058], [129750, 0.0675], [1500000, 0.0715], [Infinity, 0.0915]],
          headOfHousehold: [[27400, 0.058], [64850, 0.0675], [1000000, 0.0715], [Infinity, 0.0915]]
        }
      },
      /* Retenue salariale facultative, jusqu'a 0,5 % des salaires, plafonnee au plafond Social Security (184 500 $ en 2026). */
      employeePrograms: [
        { label: "Maine Paid Family & Medical Leave (0.50%)", rate: 0.005, wageCap: 184500 }
      ]
    },

    /* -----------------------------------------------------------------------
       NEW YORK (ajoute le 2026-10-21) - 49e Etat. Retenue d'Etat par les TABLES DE LA METHODE II du NYS Department of Taxation and Finance.
       AUCUN MECANISME NOUVEAU : `bracketTable` (Arkansas/Oregon) exprime exactement « constante imprimee + taux x (net - seuil) » ; deduction
       standard + exemption personnelle existantes. Sources (toutes lues le 2026-10-21 sur www.tax.ny.gov, HTTP 200 avec un User-Agent de
       navigateur ; pdftotext -layout + PyMuPDF, copies dans .tooling/sources/new-york-*) :
       1. NYS-50-T-NYS « New York State Withholding Tax Tables and Methods », (1/26), « Effective January 1, 2026 - December 31, 2026 »,
          https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nys.pdf (Last-Modified Mon, 03 Nov 2025 15:36:20 GMT, 23 pages).
          Page 3, « General changes for 2026 » : « The 2026 New York State personal income tax rate schedules have been revised to reflect
          certain income tax rate reductions enacted under Chapter 59 of the Laws of 2025 (Part A). Accordingly, effective for payrolls made on or
          after January 1, 2026, employers must use the revised withholding tax tables and methods in this publication to calculate the amount of
          New York State taxes to be withheld from employees. » Page 14, Table A « Combined deduction and exemption allowance (full year) » :
          annuel, celibataire 7 400 $ (0 allocation), 8 400 $ (1)... ; marie 7 950 $, 8 950 $... ; Table C « Based on a full year exemption of
          $1,000 ». Pages 16 et 18, methode II, etape 1 : « Subtract the total exemption and deduction amount from the wages to get net wages. »
          et « Note: If the annualized amount of net wages is at least $1,077,550, then you must use Method III to determine the amount to
          withhold. » (celibataire ; 2 155 350 $ marie). Pages 17 et 19, « Annual Tax Rate Schedule » (« Subtract column 3 amount from net wages.
          Multiply the result by column 4 amount. Add the result to column 5 amount ») ; celibataire, colonnes 3 / 4 / 5 : 0 / 3,90 % / 0 ; 8 500 /
          4,40 % / 332 ; 11 700 / 5,15 % / 472 ; 13 900 / 5,40 % / 586 ; 80 650 / 5,90 % / 4 190 ; 96 800 / 7,03 % / 5 143 ; 107 650 / 7,53 % /
          5 906 ; 157 650 / 6,40 % / 9 673 ; 215 400 / 11,44 % / 13 369 ; 265 400 / 7,35 % / 19 091 (jusqu'a 1 077 550 $) ; marie : 0 / 3,90 % / 0 ;
          8 500 / 4,40 % / 332 ; 11 700 / 5,15 % / 472 ; 13 900 / 5,40 % / 586 ; 80 650 / 5,90 % / 4 190 ; 96 800 / 6,57 % / 5 143 ; 107 650 /
          7,07 % / 5 855 ; 157 650 / 8,01 % / 9 388 ; 211 550 / 6,40 % / 13 708 ; 323 200 / 13,49 % / 20 854 ; 373 200 / 7,35 % / 27 600 ;
          1 077 550 / 7,65 % / 79 369 (jusqu'a 2 155 350 $). Ces taux « de retenue » (7,03 %, 11,44 %...) incluent la recuperation de la
          tranche basse : ce sont les chiffres imprimes, pas les taux de la declaration. Page 22, methode III : « Multiply the amount of annualized
          net wages from Step 1 by the decimal in column 3 » : 10,45 % de 1 077 550 $ (celibataire) ou 2 155 350 $ (marie) a 5 000 000 $ ; 11,10 %
          jusqu'a 25 000 000 $ ; 11,70 % au-dela (sur TOUT le salaire net annualise, pas sur l'exces). Taux supplementaire des primes versees a part :
          11,70 %. Les constantes par periode (hebdomadaire, etc.) sont les constantes annuelles / N, arrondies par l'agence ; verif-retenue-ny.js
          les recoupe avec les 10 grilles imprimees.
       2. FORMULAIRE ET INSTRUCTIONS IT-2104 (2026) : https://www.tax.ny.gov/pdf/current_forms/it/it2104_fill_in.pdf (Last-Modified Wed, 15 Oct 2025
          21:30:41 GMT) : « Note: Single taxpayers with one job and zero dependents, enter 0 on lines 1 and 2 (if applicable). Married taxpayers
          with or without dependents, heads of household or taxpayers that expect to itemize deductions or claim tax credits, or both, complete the
          worksheet in the instructions. » ; cases « Single or Head of household » / « Married » / « Married, but withhold at higher single rate » ;
          https://www.tax.ny.gov/pdf/current_forms/it/it2104i.pdf (IT-2104-I (2026), Last-Modified Wed, 15 Oct 2025 21:03:27 GMT) : « You may not
          claim a withholding allowance for yourself or, if married, your spouse. » ; « Heads of households with only one job: If you will use the
          head of household filing status on your state income tax return, mark the Single or Head of household box on Form IT-2104. If you have only
          one job, you may also choose to claim two additional withholding allowances on line 15 of the worksheet. » ; ligne 15 : « Head of household
          status and only one job: if applicable, enter 2 ». Le site : celibataire = 0 allocation (7 400 $), marie = 0 allocation (7 950 $, bareme
          marie), chef de famille = bareme celibataire + 2 allocations (2 000 $ ; CHOIX permis, dit sur la page). Dependants, credits (lignes 6 a
          14), deductions detaillees, deuxieme emploi, case « higher single rate » : NON modelises, dits.
       3. CONGE FAMILIAL PAYE (PFL) 2026 : https://paidfamilyleave.ny.gov/2026 (Cloudflare : refuse curl/Playwright ; texte lu par l'outil de
          lecture de pages le 2026-10-21) : « For 2026, employees will contribute 0.432 % of their gross wages per pay period » ; « a maximum annual
          contribution of $411.91 » ; « the NYSAWW is $1,833.63 ». Decision de l'agence : NYS Department of Financial Services, « PFL rate decision 2026 »,
          https://www.dfs.ny.gov/apps-and-licensing/health-insurers/pfl-rate-decision-2026-page : « The 2026 PFL rate will be set at 0.432% of an
          employee's wages each pay period », « up to and not to exceed an annual maximum employee contribution of $411.91 », « Dated: August 29,
          2025 ». Plafond de salaire : 411,91 / 0,00432 = 95 349 $ ; le site prend 1 833,63 $ x 52 = 95 348,76 $ (le plafond annuel retombe a
          411,91 $). La contribution salariale est un CHOIX de l'employeur (« may be funded by employees through payroll deductions ») : le
          calculateur applique le maximum, dit sur la page.
       4. ASSURANCE INVALIDITE (DBL / SDI) : Workers' Compensation Board, https://apps.wcb.ny.gov/content/main/DisabilityBenefits/employee-disability-benefits.jsp
          (HTTP 200, lu le 2026-10-21) : « Your employer is allowed, but not required, to take a contribution from you to offset the cost of
          providing disability benefits. Your contribution is calculated at the rate of one half of one percent of your wages, but no more than 60
          cents a week (WCL §209). » ; « If you have more than one job at the same time, with combined wages of more than $120 per week... ».
          0,60 $ x 52 = 31,20 $ par an = 0,5 % de 6 240 $ : le site applique 0,5 % jusqu'a 6 240 $ de salaire annuel.
       5. NEW YORK CITY (NON MODELISEE, chiffree sur la page) : NYS-50-T-NYC (1/26), https://www.tax.ny.gov/pdf/publications/withholding/nys50_t_nyc.pdf
          (Last-Modified Mon, 03 Nov 2025 15:37:46 GMT) : Table A annuelle 5 000 $ celibataire / 5 500 $ marie (+ 1 000 $ par allocation) ; « Annual
          Tax Rate Schedule » (celibataire et marie) : 0 / 2,05 % / 0 ; 8 000 / 2,80 % / 164 ; 8 700 / 3,25 % / 184 ; 15 000 / 3,95 % / 388 ; 25 000 /
          4,15 % / 783 ; 60 000 / 4,25 % / 2 236 ; prime separee : 4,25 %. YONKERS (NON MODELISEE) : NYS-50-T-Y (1/26), .../nys50_t_y.pdf
          (Last-Modified Mon, 03 Nov 2025 15:34:45 GMT) : « Multiply the result by 16.75% (0.1675). Withhold the resulting product from wages. » (resident
          surtax) ; non-residents : « applies the tax rate of 0.50% (0.0050) to the wages remaining after the allowed exclusion ». MCTMT : employeur
          seul, non lu a la source, la page ne le chiffre pas. CHOMAGE : a la charge de l'employeur (non relu ici : la page dit « we found none »).
       6. NON MODELE : NYC, Yonkers, dependants, credits, deuxieme emploi, « higher single rate », lignes 3 a 5 (retenue supplementaire), exonerations,
          primes versees a part (11,70 %), non-residents, arrondi par paie, pre-tax NY (Section 125, transit).
       ----------------------------------------------------------------------- */
    "new-york": {
      name: "New York",
      abbr: "NY",
      incomeTax: {
        hasIncomeTax: true,
        /* Table A annuelle a 0 allocation : 7 400 $ (celibataire, chef de famille) / 7 950 $ (marie). */
        standardDeduction: {
          single: 7400,
          marriedJoint: 7950,
          headOfHousehold: 7400
        },
        /* Allocations de l'IT-2104 : 1 000 $ chacune. Celibataire : 0 ; marie sans personne a charge : 0 ; chef de famille avec un emploi : 2 (ligne 15). */
        personalExemption: {
          single: 0,
          marriedJoint: 0,
          headOfHousehold: 2000
        },
        /* IMPOT LOCAL (selecteur du calculateur, ajoute le 06/12/2026). Chiffres IDENTIQUES a ceux deja publies sur la page (tableau NYC/Yonkers).
           Source : NYS Department of Taxation and Finance, NYS-50-T-NYC (1/26), « Annual Tax Rate Schedule » : seuils 0 / 8,000 / 8,700 / 15,000 /
           25,000 / 60,000 ; taux 0.0205 / 0.0280 / 0.0325 / 0.0395 / 0.0415 / 0.0425 ; constantes 0 / 164.00 / 184.00 / 388.00 / 783.00 / 2,236.00 ;
           deduction annuelle « Single 5,000 / Married 5,500 », zero allocation de la Ville (ligne 2 de l'IT-2104, comme le tableau de la page).
           Yonkers : NYS-50-T-Y (1/26), « Multiply the result by 16.75% (0.1675) » = impot d'Etat retenu x 16,75 % (residents). Non-residents (0,50 %) NON modelise.
           Texte des deux publications : .tooling/sources/new-york-nys50-t-nyc-2026.txt et new-york-nys50-t-y-2026.txt, relu le 06/12/2026. */
        localTax: {
          nyc: { label: "New York City income tax",
                 deduction: { single: 5000, marriedJoint: 5500, headOfHousehold: 5000 },
                 schedule: [[0, 0, 0.0205], [8000, 164, 0.028], [8700, 184, 0.0325], [15000, 388, 0.0395], [25000, 783, 0.0415], [60000, 2236, 0.0425]] },
          yonkers: { label: "Yonkers income tax", shareOfStateTax: 0.1675 }
        },
        /* Pour l'affichage et le taux marginal ; le calcul passe par bracketTable (constantes imprimees). */
        brackets: {
          single:          [[8500, 0.039], [11700, 0.044], [13900, 0.0515], [80650, 0.054], [96800, 0.059], [107650, 0.0703], [157650, 0.0753], [215400, 0.064], [265400, 0.1144], [1077550, 0.0735], [5000000, 0.1045], [25000000, 0.111], [Infinity, 0.117]],
          marriedJoint:    [[8500, 0.039], [11700, 0.044], [13900, 0.0515], [80650, 0.054], [96800, 0.059], [107650, 0.0657], [157650, 0.0707], [211550, 0.0801], [323200, 0.064], [373200, 0.1349], [1077550, 0.0735], [2155350, 0.0765], [5000000, 0.1045], [25000000, 0.111], [Infinity, 0.117]],
          headOfHousehold: [[8500, 0.039], [11700, 0.044], [13900, 0.0515], [80650, 0.054], [96800, 0.059], [107650, 0.0703], [157650, 0.0753], [215400, 0.064], [265400, 0.1144], [1077550, 0.0735], [5000000, 0.1045], [25000000, 0.111], [Infinity, 0.117]]
        },
        /* « Annual Tax Rate Schedule » imprime (NYS-50-T-NYS p. 17 et 19) : base + taux x (net - seuil). Les bornes hautes sont a 0,01 $ sous le
           seuil suivant (« at least / but less than »). Au-dela de 1 077 550 $ (celibataire) ou 2 155 350 $ (marie), methode III : le taux
           s'applique au salaire net annualise TOUT ENTIER (base 0, depart 0). */
        bracketTable: (() => {
          const celibataire = [
            { upTo: 8499.99, base: 0, rate: 0.039, from: 0 },
            { upTo: 11699.99, base: 332, rate: 0.044, from: 8500 },
            { upTo: 13899.99, base: 472, rate: 0.0515, from: 11700 },
            { upTo: 80649.99, base: 586, rate: 0.054, from: 13900 },
            { upTo: 96799.99, base: 4190, rate: 0.059, from: 80650 },
            { upTo: 107649.99, base: 5143, rate: 0.0703, from: 96800 },
            { upTo: 157649.99, base: 5906, rate: 0.0753, from: 107650 },
            { upTo: 215399.99, base: 9673, rate: 0.064, from: 157650 },
            { upTo: 265399.99, base: 13369, rate: 0.1144, from: 215400 },
            { upTo: 1077549.99, base: 19091, rate: 0.0735, from: 265400 },
            { upTo: 4999999.99, base: 0, rate: 0.1045, from: 0 },
            { upTo: 24999999.99, base: 0, rate: 0.111, from: 0 },
            { upTo: null, base: 0, rate: 0.117, from: 0 }
          ];
          const marie = [
            { upTo: 8499.99, base: 0, rate: 0.039, from: 0 },
            { upTo: 11699.99, base: 332, rate: 0.044, from: 8500 },
            { upTo: 13899.99, base: 472, rate: 0.0515, from: 11700 },
            { upTo: 80649.99, base: 586, rate: 0.054, from: 13900 },
            { upTo: 96799.99, base: 4190, rate: 0.059, from: 80650 },
            { upTo: 107649.99, base: 5143, rate: 0.0657, from: 96800 },
            { upTo: 157649.99, base: 5855, rate: 0.0707, from: 107650 },
            { upTo: 211549.99, base: 9388, rate: 0.0801, from: 157650 },
            { upTo: 323199.99, base: 13708, rate: 0.064, from: 211550 },
            { upTo: 373199.99, base: 20854, rate: 0.1349, from: 323200 },
            { upTo: 1077549.99, base: 27600, rate: 0.0735, from: 373200 },
            { upTo: 2155349.99, base: 79369, rate: 0.0765, from: 1077550 },
            { upTo: 4999999.99, base: 0, rate: 0.1045, from: 0 },
            { upTo: 24999999.99, base: 0, rate: 0.111, from: 0 },
            { upTo: null, base: 0, rate: 0.117, from: 0 }
          ];
          return { single: celibataire, marriedJoint: marie, headOfHousehold: celibataire };
        })()
      },
      /* Deux retenues salariales FACULTATIVES, au maximum : PFL 0,432 % jusqu'a 411,91 $ (plafond de salaire 1 833,63 $ x 52) ; SDI 0,5 % jusqu'a 0,60 $
         par semaine (0,5 % de 6 240 $). */
      employeePrograms: [
        { label: "New York Paid Family Leave (0.432%)", rate: 0.00432, wageCap: 95348.76 },
        { label: "New York Disability Insurance (0.50%, max $0.60 a week)", rate: 0.005, wageCap: 6240 }
      ]
    },

    /* -----------------------------------------------------------------------
       CALIFORNIA (ajoute le 2026-10-21) - 50e et DERNIER Etat. Retenue d'Etat par la METHODE B (« Exact Calculation Method ») de l'Employment
       Development Department (EDD). AUCUN MECANISME NOUVEAU : `standardDeduction` par statut, `bracketTable` (constante imprimee + taux x (net - seuil)),
       `withholdingAllowances` (credit par allocation retranche de l'impot APRES calcul, plafond de revenu infini : meme forme que l'Iowa), programme salarial sans plafond.
       Sources (toutes lues le 2026-10-21 sur edd.ca.gov, HTTP 200 avec un User-Agent de navigateur ; pdftotext -layout + PyMuPDF, copies dans .tooling/sources/california-*) :
       1. DE 44 « California Employer's Guide » 2026, « DE 44 Rev. 52 (4-26) (INTERNET) », https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de44.pdf
          (Last-Modified Fri, 17 Apr 2026 17:14:19 GMT, 132 pages). Page 51 (livret p. 43), « Method B - Exact Calculation Method » : « This method is
          based upon applying a given percentage to the wages (after deductions) which fall within a taxable income class, adding to this product the
          accumulated tax for all lower tax brackets; and then subtracting a tax credit based upon the number of allowances claimed on the Employee's
          Withholding Allowance Certificate (Form W-4 or DE 4). » Etapes : « Subtract the standard deduction amount shown in Table 3 - Standard Deduction
          Table to arrive at the employee's taxable income. », « Use Tables 5-28 - Tax Rate Table for the payroll period and marital status », « Subtract
          the tax credit shown in Table 4 - Exemption Allowance Table from the computed tax liability to arrive at the amount of tax to be withheld. »
          Pages 54 a 56 (livret p. 46 a 48), periode ANNUELLE : Table 3 « Standard Deduction Table » : $5,706 (« Single, Dual Income Married or Married with
          Multiple Employers » ; « Married - (Allowances on DE 4 of Form W-4) '0' or '1' ») ; $11,412 (« Married - ... '2' or more » ; « Unmarried Head of
          Household ») ; Table 4 « Exemption Allowance Table » : $168.30 par allocation (annuel) ; Table 1 « Low Income Exemption Table » (annuel) : $18,896 /
          $37,791 ; Tables 5, 6 et 7 (annuel, celibataire / marie / chef de famille), colonnes « If The Taxable Income Is Over / But Not Over / The Computed Tax is /
          Of the Amount Over / Plus » : voir `bracketTable` ci-dessous, recopie ligne a ligne et RECOUPEE par verif-retenue-ca.js sur le texte extrait du PDF. Les
          taux imprimes (1,1 %, 2,2 %, 4,4 %, 6,6 %, 8,8 %, 10,23 %, 11,33 %, 12,43 %, 13,53 %, 14,63 %) sont des taux de RETENUE, pas ceux de la declaration ;
          le livret ne dit pas pourquoi. Le calculateur les applique tels qu'imprimes.
          Exemples imprimes du livret (page 53) recoupes par verif-retenue-ca.js : « Example E: Semi-monthly earnings of $2,400, married, and claiming four
          allowances » -> annuel 99,20 $ ; « Example F: Annual earnings of $57,000 ... married, and claiming four allowances » -> 86,00 $.
          Page 3 : « The 2026 SDI withholding rate is 1.3 percent (.013), which provides for both State Disability Insurance (SDI) and Paid Family
          Leave (PFL) benefits. » ; « There is no SDI taxable wage limit beginning January 1, 2024. » ; page 2 : « Effective January 1, 2024, Senate Bill 951 removed the
          taxable wage limit and maximum withholdings for each employee subject to State Disability Insurance (SDI) contributions. » ; page 16 : « The SDI program is funded
          through a payroll deduction from employees' wages. Employers withhold 1.3 percent (.013) for SDI on all subject wages paid to each employee in a calendar year. »
          Page 22 : « Employee salary reduction contributions to a qualified retirement or pension plan are generally included as subject wages but are not reportable
          as PIT wages. » -> le 401(k) reste soumis au SDI (et a la FICA) mais sort de la base de l'impot d'Etat (le moteur le fait deja). Page 26 : retenue sur
          primes et options : « Bonuses and stock options 10.23 percent (.1023) » ; « Other types (such as overtime pay, commissions, sales awards, severance, and
          vacation pay) 6.6 percent (.066) » (NON modelise, dit). Chomage (UI) et formation (ETT, 0,1 %) : taxes de l'EMPLOYEUR (page 16, « ETT is an employer-paid tax » ; « The UI program is funded through payroll taxes paid by the employer »).
       2. https://edd.ca.gov/en/payroll_taxes/rates_and_withholding/ (HTTP 200, lu le 2026-10-21) : « The SDI withholding rate for 2026 is 1.3 percent. Effective January 1,
          2024, all wages are subject to SDI contributions. » ; « If an employee does not give you a properly completed state DE 4, you must withhold state income taxes from
          the employee's wages, as if the employee were single and claiming zero withholding allowances. »
       3. FORMULAIRE DE 4 « Employee's Withholding Allowance Certificate », Rev. 56 (1-26), https://edd.ca.gov/siteassets/files/pdf_pub_ctr/de4.pdf (Last-Modified Wed, 31 Dec
          2025 17:20:02 GMT) : cases d'etat civil « Single or Married (with two or more incomes) », « Married (one income) », « Head of Household » ; Worksheet A, « Allowance
          for yourself -- enter 1 », « Allowance for your spouse (if not separately claimed by your spouse) -- enter 1 », « Allowance(s) for dependent(s) » ; Worksheet C, ligne 9 :
          « Enter personal exemptions (line F of Worksheet A x $168.30). » ; « If you do not provide your employer a completed DE 4, your employer must use Single with Zero
          withholding allowance. » Mapping du site : celibataire = case 1, 1 allocation (soi-meme) ; marie = case 2, 2 allocations (soi-meme + conjoint) ; chef de famille =
          case 3, 2 allocations (soi-meme + une personne a charge : un chef de famille doit entretenir un foyer pour une personne a charge ou « other qualifying individuals »).
          Les tables du livret traitent le chef de famille comme le marie a 2 allocations ou plus (meme deduction 11 412 $, meme exoneration 37 791 $).
       4. EXONERATION DES BAS REVENUS (Table 1) : pour un salaire annuel <= 18 896 $ (celibataire, 1 allocation) ou <= 37 791 $ (marie ou chef de famille, 2 allocations) rien n'est
          retenu. Avec ces allocations la FORMULE donne deja 0 a ces seuils (celibataire : (18 896 - 5 706) = 13 190 -> 121,87 + 2,2 % x 2 111 = 168,31 - 168,30 ~ 0 ; marie :
          26 379 -> 243,74 + 2,2 % x 4 221 = 336,60 - 336,60 = 0), donc aucun mecanisme d'exoneration n'est ajoute ; verif-retenue-ca.js le controle.
       5. TROUVAILLE (NOTRE lecture, a verifier par l'agence) : les tables par tranches de salaire du livret (Methode A) sont reproduites a quelques centimes par la formule
          ci-dessous pour les tables hebdomadaire, semi-mensuelle et mensuelle, mais les tables MARIE BIMENSUELLE (Table 7) et MARIE JOURNALIERE (Table 16) ne le sont que si on
          applique la deduction de 5 706 $ (annuelle) a TOUTES les allocations, alors que le livret imprime 11 412 $ (Table 3) a partir de 2 allocations. Le calculateur suit la
          Methode B (Table 3).
       6. NON MODELE : bonus et options (10,23 % / 6,6 %), allocations pour personnes a charge ou cecite, deductions estimees (Table 2), retenue supplementaire (DE 4, ligne 2),
          exemption de retenue (DE 4, ligne 3), deuxieme emploi ou conjoint qui travaille (« Single » recommande par le livret), arrondi par paie, taxes locales (aucune lue),
          Voluntary Plan, salaires >= 1 M$ pour la Methode A (la Methode B les couvre, le moteur aussi).
       ----------------------------------------------------------------------- */
    california: {
      name: "California",
      abbr: "CA",
      incomeTax: {
        hasIncomeTax: true,
        /* Table 3 annuelle : 5 706 $ (celibataire) ; 11 412 $ (marie a 2 allocations, chef de famille). */
        standardDeduction: {
          single: 5706,
          marriedJoint: 11412,
          headOfHousehold: 11412
        },
        /* Pour l'affichage et le taux marginal ; le calcul passe par bracketTable (constantes imprimees). */
        brackets: {
          single:          [[11079, 0.011], [26264, 0.022], [41452, 0.044], [57542, 0.066], [72724, 0.088], [371479, 0.1023], [445771, 0.1133], [742953, 0.1243], [1000000, 0.1353], [Infinity, 0.1463]],
          marriedJoint:    [[22158, 0.011], [52528, 0.022], [82904, 0.044], [115084, 0.066], [145448, 0.088], [742958, 0.1023], [891542, 0.1133], [1000000, 0.1243], [1485906, 0.1353], [Infinity, 0.1463]],
          headOfHousehold: [[22173, 0.011], [52530, 0.022], [67716, 0.044], [83805, 0.066], [98990, 0.088], [505208, 0.1023], [606251, 0.1133], [1000000, 0.1243], [1010417, 0.1353], [Infinity, 0.1463]]
        },
        /* Tables 5, 6 et 7 de la Methode B (periode annuelle) : base imprimee + taux x (revenu imposable - seuil). */
        bracketTable: {
          single: [
            { upTo: 11079, base: 0, rate: 0.011, from: 0 },
            { upTo: 26264, base: 121.87, rate: 0.022, from: 11079 },
            { upTo: 41452, base: 455.94, rate: 0.044, from: 26264 },
            { upTo: 57542, base: 1124.21, rate: 0.066, from: 41452 },
            { upTo: 72724, base: 2186.15, rate: 0.088, from: 57542 },
            { upTo: 371479, base: 3522.17, rate: 0.1023, from: 72724 },
            { upTo: 445771, base: 34084.81, rate: 0.1133, from: 371479 },
            { upTo: 742953, base: 42502.09, rate: 0.1243, from: 445771 },
            { upTo: 1000000, base: 79441.81, rate: 0.1353, from: 742953 },
            { upTo: null, base: 114220.27, rate: 0.1463, from: 1000000 }
          ],
          marriedJoint: [
            { upTo: 22158, base: 0, rate: 0.011, from: 0 },
            { upTo: 52528, base: 243.74, rate: 0.022, from: 22158 },
            { upTo: 82904, base: 911.88, rate: 0.044, from: 52528 },
            { upTo: 115084, base: 2248.42, rate: 0.066, from: 82904 },
            { upTo: 145448, base: 4372.30, rate: 0.088, from: 115084 },
            { upTo: 742958, base: 7044.33, rate: 0.1023, from: 145448 },
            { upTo: 891542, base: 68169.60, rate: 0.1133, from: 742958 },
            { upTo: 1000000, base: 85004.17, rate: 0.1243, from: 891542 },
            { upTo: 1485906, base: 98485.50, rate: 0.1353, from: 1000000 },
            { upTo: null, base: 164228.58, rate: 0.1463, from: 1485906 }
          ],
          headOfHousehold: [
            { upTo: 22173, base: 0, rate: 0.011, from: 0 },
            { upTo: 52530, base: 243.90, rate: 0.022, from: 22173 },
            { upTo: 67716, base: 911.75, rate: 0.044, from: 52530 },
            { upTo: 83805, base: 1579.93, rate: 0.066, from: 67716 },
            { upTo: 98990, base: 2641.80, rate: 0.088, from: 83805 },
            { upTo: 505208, base: 3978.08, rate: 0.1023, from: 98990 },
            { upTo: 606251, base: 45534.18, rate: 0.1133, from: 505208 },
            { upTo: 1000000, base: 56982.35, rate: 0.1243, from: 606251 },
            { upTo: 1010417, base: 105925.35, rate: 0.1353, from: 1000000 },
            { upTo: null, base: 107334.77, rate: 0.1463, from: 1010417 }
          ]
        },
        /* Table 4 annuelle : 168,30 $ de credit par allocation, retranche de l'impot apres calcul, a tous les salaires. Celibataire : 1 ; marie : 2 ; chef de famille : 2. */
        withholdingAllowances: {
          perFiler: { single: 1, marriedJoint: 2, headOfHousehold: 2 },
          credit: 168.30,
          noneAbove: { single: Infinity, marriedJoint: Infinity, headOfHousehold: Infinity }
        }
      },
      /* SDI 2026 : 1,3 % de TOUS les salaires, sans plafond (SB 951, depuis le 1er janvier 2024) ; couvre aussi le Paid Family Leave. */
      employeePrograms: [
        { label: "California State Disability Insurance (1.30%)", rate: 0.013 }
      ]
    }
  }
};


if (typeof module !== "undefined" && module.exports) { module.exports = RATES_2026; }
