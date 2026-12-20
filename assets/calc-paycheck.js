/* =========================================================================
   statelinecalc.com — paycheck engine
   One engine for all 50 states. State-specific figures live in
   data/rates-2026.js, never here.

   Everything runs in the visitor's browser. No value is ever sent to a
   server. That is a compliance decision and a trust argument, and it is
   stated on the page.

   The engine is progressive enhancement only: the page must already answer
   the question in server-rendered HTML before this file loads, because AI
   crawlers do not execute JavaScript.
   ========================================================================= */
(function () {
  "use strict";

  var PERIODS = {
    annual: 1, monthly: 12, semimonthly: 24, biweekly: 26, weekly: 52
  };

  /* "hourly" is deliberately NOT in PERIODS: it has no fixed multiplier.
     How many times an hour fits in a year depends on how many hours the
     visitor actually works, which is why we ask instead of assuming 2,080.
     Added 2026-08-27 to cover the "hourly paycheck calculator" and
     "$X an hour is how much a year" query families in one page, rather
     than in a second thin page per state. */
  var HOURS_DEFAULT = 40;
  function periodsPerYear(period, hoursPerWeek) {
    if (period === "hourly") {
      var h = parseFloat(hoursPerWeek);
      if (!isFinite(h) || h <= 0) h = HOURS_DEFAULT;
      if (h > 168) h = 168;              // there are 168 hours in a week
      return h * 52;
    }
    return PERIODS[period];
  }

  var usd = new Intl.NumberFormat("en-US", {
    style: "currency", currency: "USD",
    minimumFractionDigits: 2, maximumFractionDigits: 2
  });
  var pct = function (x) { return (x * 100).toFixed(1) + "%"; };

  /* Progressive marginal tax. Bands are [upperBound, rate]; only the slice
     of income inside each band is taxed at that band's rate. */
  function progressiveTax(taxable, bands) {
    var tax = 0, lower = 0;
    for (var i = 0; i < bands.length; i++) {
      var upper = bands[i][0], rate = bands[i][1];
      if (taxable <= lower) break;
      tax += (Math.min(taxable, upper) - lower) * rate;
      lower = upper;
    }
    return tax;
  }

  /* Core calculation. Returns annual figures; the caller converts to the
     pay period the visitor asked for.

     Deliberate simplifications, stated on the page rather than hidden:
       - standard deduction only (no itemising, no credits)
       - no pre-tax deductions beyond the 401(k) field
       - no local taxes
       - Additional Medicare Tax applied on the $200,000 single threshold,
         which is how an employer actually withholds it regardless of
         filing status (IRS Topic 751)
  */
  function computeAnnual(input, R) {
    var gross = input.grossAnnual;
    var state = R.states[input.state];

    var pretax = Math.min(input.retirementPct * gross, gross);
    var afterPretax = gross - pretax;

    /* --- federal income tax --- */
    var stdDed = R.federal.standardDeduction[input.filingStatus];
    /* Look the bands up by filing status directly. The old form of this line
       tested only for "marriedJoint" and sent everything else to the single
       bands, which silently overstated federal tax for head-of-household
       filers. Fixed 2026-08-27. The fallback stays, but a missing table is
       now a bug to fix in rates, not a wrong answer served quietly. */
    var bands = R.federal.brackets[input.filingStatus] || R.federal.brackets.single;
    var taxable = Math.max(0, afterPretax - stdDed);
    var federal = progressiveTax(taxable, bands);

    /* --- FICA: computed on gross, not on after-401(k) wages --- */
    var ss = Math.min(gross, R.fica.socialSecurity.wageBase) * R.fica.socialSecurity.rate;
    var medicare = gross * R.fica.medicare.rate;
    var addlMedicare = Math.max(0, gross - R.fica.additionalMedicare.threshold)
      * R.fica.additionalMedicare.rate;

    /* --- state income tax ---
       standardDeduction accepts either a single number, for a state whose
       deduction does not vary, or a table keyed by filing status. Georgia
       needs the table: $15,000 single but $30,000 married filing jointly.
       Before 2026-08-28 only the number was read, so a state like that would
       have been given the wrong deduction for half its visitors without any
       error being raised. Added the table form rather than hard-coding a
       state, because most states that tax income work this way. */
    var stateTax = 0;
    var imposableCounty = 0;
    if (state.incomeTax.hasIncomeTax) {
      /* Most states start from pay after pre-tax contributions, as the federal
         government does. Pennsylvania does not: a 401(k) deferral is taxable
         compensation there the moment it is made, so its base is gross pay.
         Reading afterPretax for Pennsylvania would understate its tax for
         every visitor who saves for retirement. Added 2026-08-28. */
      var baseEtat = state.incomeTax.taxesRetirementDeferrals ? gross : afterPretax;
      var sd = state.incomeTax.standardDeduction;
      /* Ohio is the first state here whose exemption AMOUNT depends on income
         rather than only on the household: $2,400 a person up to $40,000 of
         income, $2,150 up to $80,000, $1,900 above. A table keyed on filing
         status cannot say that, so income tiers are read first when a state
         declares them. Added 2026-09-02. */
      var tiers = state.incomeTax.deductionByIncome;
      /* Wisconsin is the first state here whose standard deduction is a
         continuous SLOPE, not a step: 2026 Form 1-ES Instructions (D-101A),
         "$13,960 less 12% of the amount over $20,120" for a single filer.
         Each segment is either a flat amount or a straight line (base minus
         rate times income past "from"), and the table stops at the first
         segment whose upTo covers the income. Head of household has two
         slope segments back to back (22.515% then 12%) - that is what the
         law prints, not a typo; the two nearly meet at the seam. Added
         2026-09-11. */
      var slope = state.incomeTax.slidingDeduction;
      if (slope) {
        var segs = (input.filingStatus in slope) ? slope[input.filingStatus] : slope.single;
        sd = 0;
        for (var si = 0; si < segs.length; si++) {
          var seg = segs[si];
          if (seg.upTo === null || baseEtat <= seg.upTo) {
            sd = (seg.amount !== undefined) ? seg.amount
              : Math.max(0, seg.base - seg.rate * (baseEtat - seg.from));
            break;
          }
        }
      } else if (tiers) {
        for (var ti = 0; ti < tiers.length; ti++) {
          if (tiers[ti].upTo === null || baseEtat <= tiers[ti].upTo) {
            var am = tiers[ti].amounts;
            sd = (input.filingStatus in am) ? am[input.filingStatus] : am.single;
            break;
          }
        }
      } else if (sd && typeof sd === "object") {
        sd = (input.filingStatus in sd) ? sd[input.filingStatus] : sd.single;
      }
      /* Some states withdraw the deduction entirely above an income threshold
         rather than tapering it. Illinois is the first one here: its personal
         exemption is "not allowed" above $250,000, or $500,000 filing jointly.
         Without this, a high earner would be handed a deduction the state does
         not give them, and the error would be silent. Added 2026-08-28.
         The threshold is written against federal AGI; for a wage-only filer
         with no other income, pay after pre-tax contributions is the closest
         thing this calculator has to AGI, and that is what we compare. */
      var po = state.incomeTax.deductionPhaseOut;
      if (po) {
        var seuil = (input.filingStatus in po) ? po[input.filingStatus] : po.single;
        if (isFinite(seuil) && baseEtat > seuil) sd = 0;
      }
      /* Wisconsin also grants a flat PERSONAL EXEMPTION per head, on top of
         the sliding deduction: $700 for the filer, $700 for a spouse filing
         jointly, $700 per dependent. This calculator does not ask for a
         dependent count, so head of household only gets its own $700, like
         every other filing status here. Added 2026-09-11. */
      var pe = state.incomeTax.personalExemption;
      if (pe) {
        sd = (sd || 0) + ((input.filingStatus in pe) ? pe[input.filingStatus] : pe.single);
      }
      /* South Carolina is the first state here whose withholding formula adds, to the allowance, a STANDARD DEDUCTION that
         is a percentage of the wage with a ceiling: WH-1603F 2026 (Rev. 11/4/25), "10% of gross wages if claiming one or
         more allowances, up to $7,500 total". The calculator always assumes at least one allowance. Added 2026-10-20. */
      var pd = state.incomeTax.percentDeduction;
      if (pd) {
        sd = (sd || 0) + Math.min(pd.cap, pd.rate * baseEtat);
      }
      /* Massachusetts is the first state here that lets the employer subtract
         the Social Security and Medicare actually withheld from the wage
         before the state rate is applied, up to a yearly maximum: Circular M
         (Rev. 12/25), step 1 of the percentage method, "The total amount
         subtracted may not exceed $2,000". Below about $26,000 of pay the
         FICA withheld is under that cap and the deduction is smaller than
         $2,000; above it the deduction is flat. A fixed deduction would be
         wrong for every low-wage visitor. Added 2026-10-02. */
      var fd = state.incomeTax.ficaDeduction;
      if (fd) {
        sd = (sd || 0) + Math.min(fd.cap, ss + medicare + addlMedicare);
      }
      /* Oregon is the first state here whose withholding formula subtracts the
         employee's FEDERAL income tax withheld, up to a cap that shrinks as pay
         rises: Oregon Withholding Tax Formulas (150-206-436, Rev. 12-31-25),
         "BASE = wages - federal tax withheld (not to exceed [PHASE OUT]) -
         standard deduction". The cap is $8,750 for wages from $50,000 to just
         under $125,000 (single), then falls $1,750 for every $5,000 to $0 at
         $145,000; the married table starts at $250,000. The cap is read from the
         wage after a 401(k) contribution, never from the tax itself. Added
         2026-10-06. */
      var fedSub = 0;
      var fts = state.incomeTax.federalTaxSubtraction;
      if (fts) {
        var capTable = (input.filingStatus in fts.capByWages)
          ? fts.capByWages[input.filingStatus] : fts.capByWages.single;
        var cap = 0;
        for (var ci = 0; ci < capTable.length; ci++) {
          if (baseEtat < capTable[ci][0]) { cap = capTable[ci][1]; break; }
        }
        fedSub = Math.min(federal, cap);
      }
      var imposableEtat = Math.max(0, baseEtat - (sd || 0) - fedSub);
      imposableCounty = imposableEtat;
      /* Arkansas is the first state here whose RATE SCHEDULE itself is
         published as a table of segments rather than continuous marginal
         bands: AR1000ES 2026, Tax Rate Schedule. Each segment prints its own
         base tax to the dollar, and a narrow bridge table between $94,701
         and $97,800.99 raises tax by roughly 14% per $100 - a recapture
         mechanism that leaves tax about $329 higher at $100,000 and above
         than a continuous marginal calculation would give. Recomputing this
         as ordinary bands understates tax by that much at every income from
         $100,000 up, not just inside the narrow bridge. Added 2026-09-12. */
      var bt = state.incomeTax.bracketTable;
      if (bt) {
        var btSegs = (input.filingStatus in bt) ? bt[input.filingStatus] : bt.single;
        /* Arkansas, 2026-11-11: the DFA withholding formula reads income at the
           midrange of its $100 band below $100,001 and rounds the gross tax to
           the dollar (state.incomeTax.bracketLookup). Absent for other states. */
        var btLook = state.incomeTax.bracketLookup;
        var btX = imposableEtat;
        if (btLook && btX < btLook.exactFrom) {
          btX = Math.floor(btX / btLook.step) * btLook.step + btLook.step / 2;
        }
        stateTax = 0;
        for (var bi = 0; bi < btSegs.length; bi++) {
          var bs = btSegs[bi];
          if (bs.upTo === null || btX <= bs.upTo) {
            stateTax = (bs.amount !== undefined) ? bs.amount
              : (bs.adj !== undefined) ? bs.rate * btX - bs.adj
              : bs.base + bs.rate * (btX - bs.from);
            stateTax = Math.max(0, stateTax);
            if (btLook && btLook.roundTax) stateTax = Math.round(stateTax);
            break;
          }
        }
      } else {
        stateTax = progressiveTax(
          imposableEtat,
          state.incomeTax.brackets[input.filingStatus] || state.incomeTax.brackets.single
        );
      }
      /* A STEP, not a slope. Ohio owes nothing up to $26,050 of taxable income
         and then "$332.00 plus 2.75% of the amount in excess of $26,050"
         (Ohio Revised Code 5747.02, for 2026 and thereafter), so the dollar
         above the threshold costs $332 at once. A marginal bracket table
         cannot express that jump. Added 2026-09-02. */
      var nt = state.incomeTax.notch;
      if (nt && imposableEtat > nt.over) stateTax += nt.add;
      /* Connecticut is the first state here whose formula ADDS two amounts read from step tables to the
         tax, then multiplies by one minus a decimal from a third table: TPG-211 (Rev. 12/25), steps 8 to
         12 - Table C (2% tax rate phase-out add-back), Table D (tax recapture), Table E (personal tax
         credits). Each table is a list of [upper bound INCLUDED, value] read on the annualized pay after
         401(k), not on taxable income. Nothing is added when annualized taxable income is zero.
         Added 2026-10-20. */
      var sa = state.incomeTax.stepAdjustments;
      if (sa && imposableEtat > 0) {
        var pickStep = function (t) {
          var rows = (input.filingStatus in t) ? t[input.filingStatus] : t.single;
          for (var pi = 0; pi < rows.length; pi++) { if (baseEtat <= rows[pi][0]) return rows[pi][1]; }
          return rows[rows.length - 1][1];
        };
        stateTax = (stateTax + pickStep(sa.addBack) + pickStep(sa.recapture)) * (1 - pickStep(sa.credit));
      }
      /* Some states do not shrink the taxable income at all: they charge the
         full rate, then subtract a CREDIT that fades out as pay rises. Utah is
         the first one here - Publication 14, schedules 1 to 8: tax is 4.45% of
         wages, less (a base allowance minus 1.3% of the wages above a
         threshold), and never below zero. Modelling that credit as a deduction
         would give a wrong answer at every income, not only at the edges.
         Added 2026-09-02. */
      var cr = state.incomeTax.taxCredit;
      if (cr) {
        var pick = function (t) {
          return (input.filingStatus in t) ? t[input.filingStatus] : t.single;
        };
        var credit = Math.max(0, pick(cr.base)
          - Math.max(0, baseEtat - pick(cr.phaseOutStart)) * cr.phaseOutRate);
        stateTax = Math.max(0, stateTax - credit);
      }
      /* Oregon's allowances (Form OR-W-4) are each a CREDIT of $263 taken off the
         tax AFTER it is figured ("Is the personal exemption credit subtracted
         before or after the other calculations? After."). The formula gives
         them up entirely above $100,000 of wages (single) or $200,000 (married),
         the same income limits as the credit on the return. */
      var wa = state.incomeTax.withholdingAllowances;
      if (wa) {
        var pickWa = function (t) {
          return (input.filingStatus in t) ? t[input.filingStatus] : t.single;
        };
        var waCredit = baseEtat > pickWa(wa.noneAbove) ? 0 : pickWa(wa.perFiler) * wa.credit;
        stateTax = Math.max(0, stateTax - waCredit);
      }
      /* Massachusetts again: Circular M says "Do not withhold from employees
         who claim one or more exemptions if their wages are less than ...
         annually: $8,000". Below that figure nothing is withheld; at it,
         withholding starts at once. Added 2026-10-02. */
      var nwb = state.incomeTax.noWithholdingBelow;
      if (nwb && gross < nwb) stateTax = 0;
    }

    /* --- state payroll programs --- */
    var paidLeave = 0, waCares = 0;
    if (state.paidLeave) {
      var plBase = state.paidLeave.wageCap
        ? Math.min(gross, state.paidLeave.wageCap) : gross;
      paidLeave = plBase * state.paidLeave.employeeRate;
    }
    if (state.waCares && input.waCaresApplies) {
      waCares = gross * state.waCares.rate;
    }

    /* Generic employee-paid state programmes, each with its own label so the
       breakdown can name it honestly. Washington keeps its two named fields
       because its WA Cares row can be switched off by an exempt worker;
       everything else added from here on uses this list. Pennsylvania is the
       first: its 0.07% unemployment contribution comes out of every check.
       Added 2026-08-28, and it is what New Jersey's four programmes will need. */
    var programmes = [];
    (state.employeePrograms || []).forEach(function (pg) {
      var base = pg.wageCap ? Math.min(gross, pg.wageCap) : gross;
      /* A charge PER HOUR worked (Oregon's Workers' Benefit Fund, 0.9 cent an
         hour) does not depend on pay: it is figured on 2,080 hours, a full-time
         year, and the page says so. */
      programmes.push({ label: pg.label,
                        amount: pg.perHour !== undefined ? pg.perHour * 2080 : base * pg.rate });
    });
    /* Indiana is the first state here with a COUNTY income tax withheld on top of
       the state tax. Departmental Notice #1 (effective Oct. 1, 2026): state and
       county tax are both figured on the same wage after exemptions, the county
       rate is the one for the employee's county on Jan. 1, and every one of the
       92 counties has its own. The county shows as its own line, labeled with its
       name and rate, and is flagged so the breakdown does not file it under
       "payroll programs". With no county given, the state's default applies and
       the page says which one it is. Added 2026-10-06. */
    var ct = state.incomeTax.countyTax;
    if (state.incomeTax.hasIncomeTax && ct) {
      var ck = (input.county && ct.rates[input.county]) ? input.county : ct.defaultCounty;
      var cRow = ct.rates[ck];
      /* Maryland (added 2026-10-06): Anne Arundel and Frederick have a local rate
         that depends on taxable income. The Withholding Guide does not say which of
         its ten tables to use for them; we apply the table that equals or slightly
         exceeds the rate for the taxable-income step ("Use the rate that equals or
         slightly exceeds the actual local income tax rate"), to the whole taxable
         income, like every table in the Guide. Baltimore City is not a county, so
         its label does not say "County". The Guide's $5,000 floor applies to the
         local tax too. */
      var cOpts = cRow[2];
      var cTaux = cRow[1];
      if (cOpts && cOpts.graduated) {
        var cG = (input.filingStatus in cOpts.graduated) ? cOpts.graduated[input.filingStatus] : cOpts.graduated.single;
        for (var gi = 0; gi < cG.length; gi++) {
          if (cG[gi][0] === null || imposableCounty <= cG[gi][0]) { cTaux = cG[gi][1]; break; }
        }
      }
      var cRate = +(cTaux * 100).toFixed(4);
      var cFloor = state.incomeTax.noWithholdingBelow;
      programmes.push({ label: cRow[0] + ((cOpts && cOpts.city) ? "" : " County") + " income tax (" + cRate + "%)",
                        amount: (cFloor && gross < cFloor) ? 0 : imposableCounty * cTaux, county: true });
    }
    /* New York City and Yonkers (added 2026-12-06). Only when the page offers a locality choice and the visitor picks one.
       City: NYS-50-T-NYC annual schedule on pay after the 401(k), less the city deduction (no city allowances).
       Yonkers resident: 16.75% of the New York State amount. Both figures are the ones the page already prints. */
    var lt = state.incomeTax.localTax;
    if (state.incomeTax.hasIncomeTax && lt && input.locality && lt[input.locality]) {
      var lrow = lt[input.locality], lamount = 0;
      if (lrow.schedule) {
        var ldedT = lrow.deduction;
        var lded = (input.filingStatus in ldedT) ? ldedT[input.filingStatus] : ldedT.single;
        var lnet = baseEtat - lded;   /* city allowances (IT-2104 line 2) are not asked: zero, like the page's table */
        if (lnet > 0) {
          var lline = lrow.schedule[0];
          for (var li = 0; li < lrow.schedule.length; li++) { if (lnet >= lrow.schedule[li][0]) lline = lrow.schedule[li]; }
          lamount = lline[1] + (lnet - lline[0]) * lline[2];
        }
      } else {
        lamount = stateTax * lrow.shareOfStateTax;
      }
      programmes.push({ label: lrow.label, amount: lamount, city: true });
    }
    var totalProgrammes = programmes.reduce(function (t, pg) { return t + pg.amount; }, 0);

    var totalTax = federal + ss + medicare + addlMedicare + stateTax
                 + paidLeave + waCares + totalProgrammes;
    var net = gross - totalTax - pretax;

    return {
      gross: gross,
      pretax: pretax,
      federal: federal,
      socialSecurity: ss,
      medicare: medicare + addlMedicare,
      stateTax: stateTax,
      programmes: programmes,
      paidLeave: paidLeave,
      waCares: waCares,
      totalTax: totalTax,
      net: net,
      effectiveRate: gross > 0 ? totalTax / gross : 0,
      marginalRate: bandRate(taxable, bands)
    };
  }

  /* Lot C (22/10/2026) : les barèmes arrivent dans un fichier à part
     (/data/rates-2026.min.js). S'il n'a pas chargé — réseau coupé, fichier
     absent, page en cache incohérente — le calculateur ne doit JAMAIS calculer
     avec rien ni afficher un ancien chiffre : il le dit, et le bloc résultat
     reste vide. On vérifie aussi l'État demandé : un <select> d'État dont la
     valeur n'existe pas dans les données ne doit pas lever une exception en
     silence et laisser le résultat précédent à l'écran. */
  var MSG_DONNEES = '<p class="data-error" role="alert">We couldn’t load the 2026 tax data, ' +
    'so there is no result to show. Reload the page and try again.</p>';
  function donneesDisponibles(etat) {
    return typeof RATES_2026 !== "undefined" && !!RATES_2026 && !!RATES_2026.federal &&
      !!RATES_2026.fica && !!RATES_2026.states && !!RATES_2026.states[etat];
  }

  function bandRate(taxable, bands) {
    for (var i = 0; i < bands.length; i++) {
      if (taxable <= bands[i][0]) return bands[i][1];
    }
    return bands[bands.length - 1][1];
  }

  /* ---- DESIGN 1 (22/10/2026) : le resultat COMPACT --------------------------
     Sur telephone le bloc resultat faisait 1 011 px : le visiteur defilait plus
     d'un ecran DANS la carte pour atteindre ses boutons. Il se compose
     desormais de deux etages : ce qui se lit d'un coup d'oeil (le montant, une
     barre empilee Federal / FICA / State, trois chiffres), puis, dans un
     <details> ferme sur telephone, tout le detail d'avant (anneau, barres,
     lignes, PDF). Les chiffres du detail restent dans le HTML.
     La couleur n'est jamais seule : chaque segment de la barre a son nom, son
     montant et son pourcentage ecrits dans la legende.
     Les largeurs de barre sont des CLASSES (.sw-0 a .sw-100) : la CSP interdit
     style="" et ainsi le meme HTML sert au serveur (valeur par defaut, sans
     JavaScript) et au navigateur. */
  /* Part entiere de chacun, puis les points manquants aux plus grandes
     decimales : la somme fait 100 (cf. render, meme methode). */
  function repartirPct(valeurs, total) {
    var n = valeurs.length;
    if (!(total > 0) || !n) { return valeurs.map(function () { return 0; }); }
    var bruts = valeurs.map(function (v) { return (v / total) * 100; });
    var bas = bruts.map(function (x) { return Math.floor(x); });
    var somme = bas.reduce(function (x, y) { return x + y; }, 0);
    var reste = Math.max(0, Math.min(n, 100 - somme));
    var ordre = bruts.map(function (x, i) { return { i: i, frac: x - Math.floor(x) }; })
                     .sort(function (u, v) { return v.frac - u.frac; });
    for (var k = 0; k < reste; k++) { bas[ordre[k].i]++; }
    return bas;
  }
  var LEGENDE = [["fed", "Federal"], ["fica", "FICA"], ["state", "State"]];
  function seg(cle, p) { return p > 0 ? '<i class="stack-seg seg-' + cle + ' sw-' + p + '"></i>' : ""; }
  function resultatCompact(a, hoursPerWeek, display, label) {
    var div = periodsPerYear(display, hoursPerWeek);
    var v = function (n) { return usd.format(n / div); };
    var unite = String(label).toLowerCase();
    var autres = 0, local = false;
    (a.programmes || []).forEach(function (pg) { autres += pg.amount; if (pg.county || pg.city) local = true; });
    var etat = a.stateTax + a.paidLeave + a.waCares + autres;
    var montants = [a.federal, a.socialSecurity + a.medicare, etat];
    var p = repartirPct(montants.concat([a.net, a.pretax]), a.gross);
    var html =
      '<p class="result-label">Your take-home pay</p>' +
      '<p class="result-head num"><span data-anime>' + v(a.net) + "</span> " +
      '<span class="result-unit">' + unite + "</span></p>" +
      '<div class="stack" aria-hidden="true">' +
        seg("fed", p[0]) + seg("fica", p[1]) + seg("state", p[2]) + seg("keep", p[3]) + seg("defer", p[4]) +
      "</div>" +
      '<ul class="stack-legend">' +
        LEGENDE.map(function (l, i) {
          /* « State & local » des qu'une ligne locale (comte, ville) est comptee avec l'Etat,
             comme dans le detail ; « <1% » plutot que « 0% » a cote d'un montant non nul. */
          var nom = (l[0] === "state" && local) ? "State &amp; local" : l[1];
          var part = (p[i] === 0 && montants[i] > 0) ? "&lt;1%" : p[i] + "%";
          return '<li class="leg-' + l[0] + '"><span class="stack-nom">' + nom + "</span>" +
                 '<span class="stack-montant num">' + v(montants[i]) + "</span>" +
                 '<span class="stack-pct num">' + part + "</span></li>";
        }).join("") +
      "</ul>" +
      '<p class="result-note">You keep <strong class="num">' + p[3] + "%</strong> of your gross pay." +
      (p[4] > 0 ? " Another " + p[4] + "% goes into your 401(k), and that money is still yours." : "") + "</p>";
    return { html: html, amount: v(a.net), unit: unite };
  }
  /* Etat vide ou saisie refusee : jamais une carte blanche. La carte garde sa
     forme (montant, barre, trois lignes) avec des tirets, et dit quoi faire. */
  function resultatVide(message) {
    return '<p class="result-label">Your take-home pay</p>' +
      '<p class="result-head num">&mdash;</p>' +
      '<div class="stack stack-vide" aria-hidden="true"></div>' +
      '<ul class="stack-legend">' +
        LEGENDE.map(function (l) {
          return '<li class="leg-' + l[0] + '"><span class="stack-nom">' + l[1] + "</span>" +
                 '<span class="stack-montant num">&mdash;</span></li>';
        }).join("") +
      "</ul>" +
      '<p class="result-empty">' + message + "</p>";
  }
  var MSG_VIDE = "Enter your gross pay above to see your take-home pay.";
  var MSG_REFUSE = "Correct the amount above to see your take-home pay.";

  /* ---------------------------------------------------------------------
     Wiring. Bails out silently if the page has no calculator, so the same
     script can be included site-wide.
     --------------------------------------------------------------------- */
  function init() {
    var form = document.querySelector("[data-paycheck-form]");
    var out = document.querySelector("[data-paycheck-result]");
    if (!form || !out) return;
    /* La barre collante (mobile) : « Take-home $X par mois » + « Edit ». Sa
       place est reservee dans le flux par le HTML ; ici on ne change que du texte. */
    var barre = document.querySelector("[data-result-bar]");
    var barreMontant = barre ? barre.querySelector("[data-bar-amount]") : null;
    var barreUnite = barre ? barre.querySelector("[data-bar-unit]") : null;
    function majBarre(montant, legende) {
      if (barreMontant) barreMontant.textContent = montant;
      if (barreUnite) barreUnite.textContent = legende;
    }
    if (typeof RATES_2026 === "undefined") {
      majBarre("—", "Tax data not loaded");
      out.innerHTML = MSG_DONNEES;
      form.addEventListener("submit", function (e) { e.preventDefault(); });
      return;
    }

    /* L'Etat vient de data-state sur les 10 pages /paycheck-calculator/<etat>/,
       ou il est FIXE. Les pages "X an hour is how much a year" ne portent aucun
       Etat : elles ajoutent un <select name="state">, et l'Etat doit alors etre
       relu a CHAQUE calcul, pas une seule fois au chargement.
       Ajoute le 05/09/2026 : ces pages n'avaient aucun champ de saisie, donc
       aucun moyen pour le visiteur d'obtenir son propre chiffre. */
    function etatCourant() {
      return (form.elements.state && form.elements.state.value)
             || form.getAttribute("data-state");
    }

    var hoursField = form.querySelector("[data-hours-field]");

    /* The hours-per-week question only makes sense when something on the
       page is expressed per hour. Showing it the rest of the time is noise;
       hiding it when it IS needed silently changes the answer. */
    function syncHours() {
      if (!hoursField) return;
      var needed = form.elements.period.value === "hourly" ||
                   form.elements.display.value === "hourly";
      hoursField.hidden = !needed;
    }

    /* Lit un montant comme un LECTEUR le lit, pas comme parseFloat le lit.
       Trouve le 02/09/2026 en se mettant a la place d'un visiteur : on tape
       "75,000", la forme que tout Americain ecrit, et parseFloat s'arrete a la
       virgule. Le site repondait alors "votre net : $5.77 par mois" - un
       resultat FAUX, affiche sans le moindre avertissement, sur un salaire de
       75 000 $ lu comme 75 $. "$75000" etait de son cote purement REFUSE.
       Un calculateur d'argent qui se trompe en silence sur la saisie la plus
       courante est pire qu'un calculateur qui refuse.

       On accepte donc ce que les gens ecrivent : le signe dollar, les espaces
       (y compris l'insecable que collent les copier-coller), et la virgule des
       milliers. Convention americaine, assumee : la virgule separe les
       milliers, le point les decimales. On refuse tout le reste. */
    function montantSaisi(texte) {
      if (typeof texte !== "string") return NaN;
      var net = texte.replace(/[\s\u00a0\u202f]/g, "").replace(/^[$]/, "").replace(/,/g, "");
      /* Apres nettoyage il ne reste qu'un nombre, sinon on refuse. Sans ce
         controle, "12abc" passerait pour 12. */
      if (!/^\d*\.?\d+$/.test(net)) return NaN;
      return parseFloat(net);
    }

    /* ---- Saisie invalide : ne jamais laisser un ancien chiffre a l'ecran ----
       Audit UX 22/10/2026 : apres "-5000" ou "abc", le message d'erreur
       s'affichait MAIS le dernier resultat restait visible, et "99999999999"
       donnait 4,6 milliards par mois. Trois regles :
       1. saisie invalide -> le bloc resultat est VIDE (sa hauteur reste
          reservee par .result{min-height}, donc pas de saut de page) ;
       2. aria-invalid="true" sur le champ + aria-describedby vers le message ;
       3. plafond sur le brut ANNUALISE : 10 000 000 $/an. Au-dela de ~600 000 $
          les tranches federales sont plates et le salaire n'apprend plus rien
          au visiteur ; une saisie plus haute est presque toujours une faute de
          frappe (un zero de trop, un montant en cents).
       Aucun calcul de paie n'est touche : seul ce qui entre dans le moteur. */
    var PLAFOND_ANNUEL = 10000000;
    var champSalaire = form.elements.salary;
    var blocChamp = champSalaire.closest(".field");
    var msgErreur = blocChamp ? blocChamp.querySelector(".error") : null;
    if (msgErreur && !msgErreur.id) msgErreur.id = "salary-error";
    var descriptionInitiale = champSalaire.getAttribute("aria-describedby");

    function verifierMontant(brut, salary, annuel) {
      if (typeof brut === "string" && /^\s*$/.test(brut)) {
        return "Enter your pay, for example 75000.";
      }
      if (/^\s*[-−]/.test(brut)) return "Enter an amount greater than zero.";
      if (!isFinite(salary)) return "Enter a number like 75000. Only digits, commas, a dollar sign and one decimal point are accepted.";
      if (salary <= 0) return "Enter an amount greater than zero.";
      if (annuel > PLAFOND_ANNUEL) return "That adds up to more than $10,000,000 a year. Enter a smaller amount.";
      return "";
    }
    function marquerInvalide(message) {
      if (blocChamp) blocChamp.classList.add("is-invalid");
      if (msgErreur) { msgErreur.textContent = message; }
      champSalaire.setAttribute("aria-invalid", "true");
      var vide = typeof champSalaire.value === "string" && /^\s*$/.test(champSalaire.value);
      majBarre("—", "Enter your pay above");
      out.innerHTML = resultatVide(vide ? MSG_VIDE : MSG_REFUSE);
      if (msgErreur) {
        var ids = (descriptionInitiale ? descriptionInitiale + " " : "") + msgErreur.id;
        champSalaire.setAttribute("aria-describedby", ids);
      }
    }
    function marquerValide() {
      if (blocChamp) blocChamp.classList.remove("is-invalid");
      champSalaire.removeAttribute("aria-invalid");
      if (descriptionInitiale) champSalaire.setAttribute("aria-describedby", descriptionInitiale);
      else champSalaire.removeAttribute("aria-describedby");
    }

    function read() {
      var texteBrut = form.elements.salary.value;
      var salary = montantSaisi(texteBrut);
      var per = form.elements.period.value;
      var hoursBrut = form.elements.hours ? form.elements.hours.value : String(HOURS_DEFAULT);
      var hours = montantSaisi(hoursBrut);
      if (!isFinite(hours) || hours <= 0) hours = HOURS_DEFAULT;

      var verdict = verifierMontant(texteBrut, salary, salary * (isFinite(salary) ? periodsPerYear(per, hours) : 0));
      if (verdict) { marquerInvalide(verdict); return null; }
      marquerValide();

      var retraite = montantSaisi(form.elements.retirement.value);
      if (!isFinite(retraite) || retraite < 0) retraite = 0;

      return {
        grossAnnual: salary * periodsPerYear(per, hours),
        hoursPerWeek: hours,
        filingStatus: form.elements.filing.value,
        retirementPct: retraite / 100,
        state: etatCourant(),
        county: form.elements.county ? form.elements.county.value : undefined,
        locality: form.elements.locality ? form.elements.locality.value : undefined,
        waCaresApplies: form.elements.wacares ? form.elements.wacares.checked : true
      };
    }

    /* ---- LA REPARTITION DE LA PAIE, en une seule source ------------------
       Le camembert, les barres et les lignes chiffrees lisent TOUS ce tableau.
       Trois representations d'un meme calcul qui se contrediraient seraient
       pires que pas de graphique du tout.

       ⛔ Le 401(k) n'est PAS en rouge. Le rouge, sur ce site, veut dire « cet
       argent ne t'appartient plus ». Une cotisation 401(k) reste ton argent :
       elle est differee, pas prelevee. La peindre comme un impot serait une
       erreur de fond, pas de style — et c'est exactement le genre de nuance
       qu'aucun concurrent ne fait. */
    function repartition(a) {
      var segs = [{ cle: "net", libelle: "Take-home pay", montant: a.net, couleur: "keep" }];
      segs.push({ cle: "fed", libelle: "Federal income tax", montant: a.federal, couleur: "fed" });
      segs.push({ cle: "fica", libelle: "Social Security and Medicare",
                  montant: a.socialSecurity + a.medicare, couleur: "fica" });
      if (a.stateTax > 0) segs.push({ cle: "state", libelle: "State income tax",
                                      montant: a.stateTax, couleur: "state" });
      var autres = 0, comte = 0, ville = 0;
      if (a.paidLeave > 0) autres += a.paidLeave;
      if (a.waCares > 0) autres += a.waCares;
      (a.programmes || []).forEach(function (pg) {
        if (pg.amount > 0) { if (pg.city) ville += pg.amount; else if (pg.county) comte += pg.amount; else autres += pg.amount; }
      });
      if (comte > 0) segs.push({ cle: "county", libelle: "County income tax",
                                 montant: comte, couleur: "prog" });   /* not "state": two neighbouring slices of one navy would read as one */
      if (ville > 0) segs.push({ cle: "city", libelle: "City income tax",
                                 montant: ville, couleur: "prog" });
      if (autres > 0) segs.push({ cle: "prog", libelle: "State payroll programs",
                                  montant: autres, couleur: "prog" });
      if (a.pretax > 0) segs.push({ cle: "401k", libelle: "401(k), still yours",
                                    montant: a.pretax, couleur: "defer" });
      return segs.filter(function (s) { return s.montant > 0; });
    }

    /* Le camembert. Un seul <circle> par part, rayon 15.915 : sa circonference
       vaut 100, donc stroke-dasharray se lit directement en pourcents. Aucune
       bibliotheque — une bibliotheque de graphiques pour un anneau couterait
       de 40 a 200 Ko, soit une a six fois tout le poids du site. */
    function camembert(segs, brut, pctNet) {
      /* pctNet vient de la repartition reconciliee, il n'est PAS recalcule ici :
         deux arrondis independants peuvent donner 78 au centre et 79 dans la
         liste, a trois centimetres l'un de l'autre. */
      var off = 25, parts = "";   /* 25 = demarrer a midi plutot qu'a 3 heures */
      segs.forEach(function (s) {
        var p = brut > 0 ? (s.montant / brut) * 100 : 0;
        parts += '<circle class="donut-seg donut-' + s.couleur + '" cx="21" cy="21" r="15.915"' +
                 ' fill="none" stroke-width="5" stroke-dasharray="' + p.toFixed(2) + ' ' +
                 (100 - p).toFixed(2) + '" stroke-dashoffset="' + off.toFixed(2) + '"></circle>';
        off -= p;
      });
      return '<svg class="donut" viewBox="0 0 42 42" aria-hidden="true" focusable="false">' +
             '<circle class="donut-fond" cx="21" cy="21" r="15.915" fill="none" stroke-width="5"></circle>' +
             parts + "</svg>" +
             '<p class="donut-centre"><span class="donut-pct num">' + pctNet + "%</span>" +
             '<span class="donut-mot">you keep</span></p>';
    }

    /* Le chiffre qui monte. ~350 ms, uniquement sur le montant principal : le
       visiteur vient chercher CE nombre, l'animer le designe. Tout animer
       n'aurait designe rien du tout.
       prefers-reduced-motion n'est pas une option ici : pour quelqu'un sujet au
       mal des transports vestibulaire, un nombre qui defile est un symptome. */
    var animation = null;
    function animerChiffre(el, valeur, formate) {
      if (animation) { cancelAnimationFrame(animation); animation = null; }
      var reduit = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduit || !window.requestAnimationFrame || valeur <= 0) { el.textContent = formate(valeur); return; }
      var debut = null, duree = 350;
      function pas(t) {
        if (debut === null) debut = t;
        var p = Math.min((t - debut) / duree, 1);
        /* Sortie en douceur : la fin compte plus que le debut, c'est la que
           l'oeil se pose sur le chiffre definitif. */
        el.textContent = formate(valeur * (1 - Math.pow(1 - p, 3)));
        if (p < 1) animation = requestAnimationFrame(pas); else animation = null;
      }
      animation = requestAnimationFrame(pas);
    }

    /* Le premier rendu (au chargement) ne compte pas depuis zero : le HTML porte deja
       le meme montant (lib/mobile.js), le faire repartir de 0 serait un clignotement. */
    var premierRendu = true;
    function render() {
      var sansAnimation = premierRendu;
      premierRendu = false;
      syncHours();
      var input = read();
      if (!input) return;
      if (!donneesDisponibles(input.state)) { majBarre("—", "Tax data not loaded"); out.innerHTML = MSG_DONNEES; return; }

      var a = computeAnnual(input, RATES_2026);
      var div = periodsPerYear(form.elements.display.value, input.hoursPerWeek);
      var v = function (n) { return usd.format(n / div); };
      var label = form.elements.display.options[form.elements.display.selectedIndex].text;

      var rows = [
        ["Federal income tax", a.federal],
        ["Social Security (6.2%)", a.socialSecurity],
        ["Medicare (1.45%)", a.medicare]
      ];
      if (a.stateTax > 0) rows.push(["State income tax", a.stateTax]);
      if (a.paidLeave > 0) rows.push(["WA Paid Leave (0.807%)", a.paidLeave]);
      if (a.waCares > 0) rows.push(["WA Cares (0.58%)", a.waCares]);
      (a.programmes || []).forEach(function (pg) {
        if (pg.amount > 0) rows.push([pg.label, pg.amount]);
      });
      if (a.pretax > 0) rows.push(["401(k) contribution", a.pretax]);

      var segs = repartition(a);
      /* Part exacte, pour les largeurs de barre et les parts du camembert :
         celles-la ne s'additionnent pas a l'oeil, elles se dessinent. */
      var part = function (m) { return a.gross > 0 ? (m / a.gross) * 100 : 0; };

      /* ⛔ LES POURCENTAGES AFFICHES SE REPARTISSENT, ILS NE S'ARRONDISSENT PAS
         CHACUN DE SON COTE. Le 05/09/2026, arrondir chaque part separement
         donnait 101 % dans 19 cas sur 36 testes : Ohio a 85 000 $ affichait
         79 + 12 + 8 + 2. Le camembert etait juste — seuls les libelles chiffres
         derivaient — mais un lecteur qui additionne trouve 101, et une IA qui
         cite la page reprend 101. Sur un site dont l'argument est l'exactitude,
         c'est le pire endroit ou se tromper d'un point.
         Methode du plus fort reste : on prend la partie entiere de chacun, puis
         on distribue les points manquants aux parts dont la decimale etait la
         plus grande. La somme fait 100 par construction. */
      var pcts = repartirPct(segs.map(function (s) { return s.montant; }), a.gross);
      var pctDe = function (cle) {
        for (var i = 0; i < segs.length; i++) { if (segs[i].cle === cle) return pcts[i]; }
        return 0;
      };

      /* Le resume en toutes lettres n'est pas un pis-aller pour lecteur d'ecran :
         c'est la phrase que les moteurs generatifs peuvent citer, et le camembert
         ne leur dit rien. Un graphique sans son equivalent texte est invisible
         deux fois.

         ⛔ Le 401(k) est sorti de la phrase « the rest goes to ». Premiere
         version, le 05/09/2026 : elle rangeait la cotisation 401(k) avec les
         impots, ce qui est FAUX — cet argent n'est pas pris, il est differe.
         Une phrase destinee a etre citee par une IA doit etre juste au mot pres.
         Corrige au passage : « Social Security and Medicare TAKES » — sujet
         pluriel. On ecrit « at X percent », qui ne s'accorde avec rien. */
      var prelevements = segs.filter(function (s) { return s.cle !== "net" && s.cle !== "401k"; });
      var differe = segs.filter(function (s) { return s.cle === "401k"; })[0];
      var morceaux = prelevements.map(function (s) {
        return s.libelle.replace(/^State income tax$/, "state income tax")
                        .replace(/^Federal income tax$/, "federal income tax")
                        .replace(/^State payroll programs$/, "state payroll programs")
                        .replace(/^County income tax$/, "county income tax")
                        .replace(/^City income tax$/, "city income tax") +
               " at " + pctDe(s.cle) + " percent";
      });
      var dernier = morceaux.pop();
      var liste = morceaux.length ? morceaux.join(", ") + " and " + dernier : dernier;
      var resume = "Of " + v(a.gross) + " gross, you keep " + v(a.net) + " — " +
                   /* « takes the rest » serait faux des qu'un 401(k) existe :
                      le reste n'est alors pas entierement du prelevement. */
                   pctDe("net") + " percent. Withholding accounts for " + liste + "." +
                   (differe ? " A further " + v(differe.montant) + ", " +
                    pctDe("401k") + " percent, goes to your 401(k), which is " +
                    "deferred rather than taken." : "");

      var compact = resultatCompact(a, input.hoursPerWeek, form.elements.display.value, label);
      majBarre(compact.amount, "Take-home pay " + compact.unit);
      /* Le detail (anneau, barres, lignes, PDF) : ouvert sur ordinateur, ferme sur
         telephone, et il garde son etat tant que le visiteur tape (render() recree
         le bloc a chaque frappe). */
      var ancien = out.querySelector(".breakdown");
      /* Mise en page 2 colonnes (main.layout-2col, >= 1100 px) : le resultat est compact a droite du
         formulaire, le detail reste ferme jusqu'a ce que le visiteur l'ouvre. */
      var deuxCol = !!(document.querySelector("main.layout-2col") && window.matchMedia && window.matchMedia("(min-width: 1100px)").matches);
      var ouvert = ancien ? ancien.open : (!deuxCol && !!(window.matchMedia && window.matchMedia("(min-width: 768px)").matches));
      var actionsPdf = '<div class="result-actions">' +
          '<button type="button" class="btn btn-secondary" data-print-pdf>Download as PDF</button>' +
        "</div>";
      var detail =
        '<details class="breakdown"' + (ouvert ? " open" : "") + '><summary>See full breakdown</summary>' +
        '<div class="breakdown-corps">' +
        '<div class="repartition">' +
          '<div class="donut-wrap">' + camembert(segs, a.gross, pctDe("net")) + "</div>" +
          '<ul class="parts">' +
            segs.map(function (s, i) {
              return '<li class="part part-' + s.couleur + '">' +
                     '<span class="part-nom">' + s.libelle + "</span>" +
                     '<span class="part-montant num">' + v(s.montant) + "</span>" +
                     '<span class="part-pct num">' + pcts[i] + "%</span>" +
                     '<span class="part-piste"><i class="part-barre"></i></span></li>';
            }).join("") +
          "</ul>" +
        "</div>" +
        '<p class="visually-hidden">' + resume + "</p>" +
        "<hr>" +
        '<dl class="u-m-0">' +
        '<div class="line"><dt>Gross pay</dt><dd class="num">' + v(a.gross) + "</dd></div>" +
        rows.map(function (r) {
          return '<div class="line"><dt>' + r[0] + '</dt><dd class="num">&minus;' + v(r[1]) + "</dd></div>";
        }).join("") +
        "</dl><hr>" +
        '<div class="line line-total"><dt>Take-home pay</dt><dd class="num">' + v(a.net) + "</dd></div>" +
        '<div class="line"><dt>Effective tax rate</dt><dd class="num">' + pct(a.effectiveRate) + "</dd></div>" +
        '<div class="line"><dt>Federal marginal rate</dt><dd class="num">' + pct(a.marginalRate) + "</dd></div>" +
        /* Le bouton PDF et le lien vers le comparateur, ajoutes le 12/09/2026.
           window.print() seulement : aucune bibliotheque, rien n'est envoye
           nulle part. Le lien passe le salaire ANNUEL BRUT deja tape — pas la
           periode affichee — pour que le comparateur reparte du meme chiffre
           sans que le visiteur le retape. */
        (deuxCol ? "" : actionsPdf) +
        "</div></details>";
      var lienComparer =
        '<p class="compare-cta"><a href="/state-comparison/?state=' + encodeURIComponent(input.state) +
        '&salary=' + Math.round(a.gross) + '">Compare ' +
        (RATES_2026.states[input.state] ? RATES_2026.states[input.state].name : input.state) +
        ' with another state &rarr;</a></p>';
      /* Pages 2 colonnes : le bouton PDF reste visible hors du detail ferme, sur la meme ligne que le lien. */
      var html = compact.html + detail +
        (deuxCol ? '<div class="result-pied">' + lienComparer + actionsPdf + "</div>" : lienComparer);

      out.innerHTML = html;

      /* Les largeurs de barre sont posees APRES l'insertion, pas dans le HTML :
         la CSP interdit l'attribut style="", donc on passe par la propriete. */
      var barres = out.querySelectorAll(".part-barre");
      segs.forEach(function (s, i) { if (barres[i]) barres[i].style.width = part(s.montant).toFixed(2) + "%"; });

      var cible = out.querySelector("[data-anime]");
      if (cible && !sansAnimation) animerChiffre(cible, a.net / div, function (x) { return usd.format(x); });
    }

    /* Sur un telephone, le resultat vit sous le bouton et donc SOUS l'ecran :
       le visiteur appuie sur « Calculate » et rien ne bouge devant lui. Vu en
       capture le 02/09/2026 sur un iPhone 13 — il faut deviner qu'il faut
       faire defiler pour trouver sa reponse. On l'amene donc au resultat,
       mais seulement s'il n'est pas deja visible : deplacer la page sous les
       yeux de quelqu'un qui voyait deja sa reponse serait pire que le
       probleme. Le clavier virtuel se referme au passage. */
    function montrerLeResultat() {
      if (!out) return;
      var r = out.getBoundingClientRect();
      var dejaVu = r.top >= 0 && r.bottom <= (window.innerHeight || 0);
      if (dejaVu) return;
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      out.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    /* Delegation sur `out`, pose une seule fois : le bouton est recree a
       chaque render(), mais le conteneur qui le porte ne change jamais. */
    out.addEventListener("click", function (e) {
      if (e.target.closest("[data-print-pdf]")) window.print();
    });

    /* « Edit » (barre collante) : l'ancre ramene au champ, puis on y pose le
       curseur sans refaire defiler (le clavier s'ouvre, le visiteur retape). */
    var editer = document.querySelector("[data-result-edit]");
    if (editer) editer.addEventListener("click", function () {
      setTimeout(function () { try { champSalaire.focus({ preventScroll: true }); } catch (e) { champSalaire.focus(); } }, 0);
    });
    /* A l'impression le detail doit etre ouvert : un <details> ferme n'imprime
       pas son contenu. */
    var rouverts = [];
    window.addEventListener("beforeprint", function () {
      document.querySelectorAll("details.breakdown").forEach(function (d) {
        if (!d.open) { d.open = true; rouverts.push(d); }
      });
    });
    window.addEventListener("afterprint", function () {
      rouverts.forEach(function (d) { d.open = false; });
      rouverts = [];
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      render();
      montrerLeResultat();
    });
    /* Le « change » d'un champ texte arrive au blur, c'est-a-dire au mousedown sur « See full
       breakdown » : sans garde, render() remplacait le <details> entre mousedown et mouseup et le
       premier clic etait perdu. Si rien n'a change depuis le dernier rendu, on ne refait rien. */
    var derniereSignature = null;
    function signature() {
      var t = [];
      for (var i = 0; i < form.elements.length; i++) { t.push(form.elements[i].value); }
      return t.join("|");
    }
    function rendre() { derniereSignature = signature(); render(); }
    /* 20/12/2026 (GO PDG) : boutons Salary/Hourly, equivalent horaire, $ et milliers.
       Seulement sur les pages d'Etat NON gelees : les 6 gelees ne bougent pas avant
       le 26/01/2027 (retirer alors la liste). Tout est ajoute par script : sans lui,
       le formulaire d'origine reste complet. */
    var GELEES = ["washington", "michigan", "georgia", "arizona", "minnesota", "pennsylvania"];
    var etatFixe = form.getAttribute("data-state");
    if (etatFixe && GELEES.indexOf(etatFixe) === -1
        && window.location.pathname.indexOf("/paycheck-calculator/" + etatFixe + "/") === 0) confort();

    function confort() {
      var periode = form.elements.period;
      function heures() {
        var h = montantSaisi(form.elements.hours ? form.elements.hours.value : "");
        return isFinite(h) && h > 0 ? Math.min(h, 168) : HOURS_DEFAULT;
      }
      function milliers(x) { return x.toLocaleString("en-US", { maximumFractionDigits: 2 }); }

      var bascule = document.createElement("div");
      bascule.className = "pay-type";
      bascule.setAttribute("role", "group");
      bascule.setAttribute("aria-label", "Pay type");
      bascule.innerHTML = '<button type="button" data-type="annual">Salary</button>' +
                          '<button type="button" data-type="hourly">Hourly</button>';
      blocChamp.parentNode.insertBefore(bascule, blocChamp);

      var cadre = document.createElement("div");
      cadre.className = "money";
      champSalaire.parentNode.insertBefore(cadre, champSalaire);
      cadre.innerHTML = '<span class="money-sign" aria-hidden="true">$</span>';
      cadre.appendChild(champSalaire);

      var equivalent = document.createElement("span");
      equivalent.className = "help pay-equivalent";
      cadre.parentNode.insertBefore(equivalent, cadre.nextSibling);

      function maj() {
        var horaire = periode.value === "hourly";
        bascule.querySelectorAll("button").forEach(function (b) {
          b.setAttribute("aria-pressed", String((b.getAttribute("data-type") === "hourly") === horaire));
        });
        var v = montantSaisi(champSalaire.value);
        var annuel = v * periodsPerYear(periode.value, heures());
        if (!(v > 0) || !(annuel <= PLAFOND_ANNUEL)) { equivalent.textContent = ""; return; }
        equivalent.textContent = horaire
          ? "\u2248 $" + milliers(Math.round(annuel)) + " a year at " + heures() + " hours a week"
          : "\u2248 " + usd.format(annuel / (heures() * 52)) + " an hour at " + heures() + " hours a week";
      }
      function formater() {
        var v = montantSaisi(champSalaire.value);
        if (isFinite(v)) champSalaire.value = milliers(v);
      }
      var memoire = null;
      /* Changer de type CONVERTIT le montant : 75 000 $/an ne doit pas devenir 75 000 $/h. */
      bascule.addEventListener("click", function (e) {
        var b = e.target.closest("button");
        if (!b) return;
        var vers = b.getAttribute("data-type");
        if ((vers === "hourly") === (periode.value === "hourly")) return;
        var v = montantSaisi(champSalaire.value);
        /* Aller-retour sans retouche : on rend le montant d origine, sinon l arrondi
           horaire transformait 75 000 en 75 005. */
        if (memoire && memoire.donne === champSalaire.value && memoire.type === vers && memoire.h === heures()) {
          var actuel = champSalaire.value;
          champSalaire.value = memoire.avant;
          periode.value = memoire.periode;
          memoire = null;
          rendre(); maj(); return;
        }
        var depart = { avant: champSalaire.value, periode: periode.value,
                       type: periode.value === "hourly" ? "hourly" : "annual", h: heures() };
        if (v > 0) {
          var annuel = v * periodsPerYear(periode.value, heures());
          champSalaire.value = milliers(vers === "hourly"
            ? Math.round(annuel / (heures() * 52) * 100) / 100 : Math.round(annuel));
        }
        periode.value = vers;
        depart.donne = champSalaire.value;
        memoire = depart;
        rendre();
        maj();
      });
      form.addEventListener("input", maj);
      form.addEventListener("change", maj);
      champSalaire.addEventListener("blur", function () { formater(); derniereSignature = signature(); });
      formater();
      maj();
    }
    form.addEventListener("input", rendre);
    form.addEventListener("change", function () { if (signature() !== derniereSignature) rendre(); });
    rendre();   // the block is never empty, so it never grows on first use
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  /* Expose exprès, pour que les tests puissent verifier le calcul sans
     passer par le DOM. periodsPerYear en fait partie : c'est lui qui porte
     la conversion horaire, donc c'est lui qu'il faut pouvoir tester. */
  window.StateLineCalc = {
    computeAnnual: computeAnnual,
    donneesDisponibles: donneesDisponibles,
    MSG_DONNEES: MSG_DONNEES,
    resultatCompact: resultatCompact,
    repartirPct: repartirPct,
    PERIODS: PERIODS,
    periodsPerYear: periodsPerYear
  };
})();
