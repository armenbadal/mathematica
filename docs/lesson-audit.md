# Դասերի որակի աուդիտի կենտրոնական մատյան

## Շրջանակ և մեթոդ

Աուդիտը ներառում է բոլոր 28 lesson JSON և 6 module JSON ֆայլերը, runtime սխեման, loader-ը, գեներատորը, LessonView/DiagramRenderer-ը, լաբորատորիաների registry-ն ու renderer-ները, ինչպես նաև որակի չափանիշը, ուսումնական քարտեզը, ուսուցչի ուղեցույցը և նախկին կոտորակների/երկրաչափության վերանայումները։ Գնահատվել է հասկացությունը, ոչ թե միայն JSON դաշտի առկայությունը։ Ստատիկ կոդի ընթերցումը չի ներկայացվում որպես browser փորձարկում։

## Սկզբնական աուդիտի ամփոփ արդյունք

- Իրական գույքագրում՝ **28 դաս**, **6 մոդուլ**, **117 տեսության բաժին**։
- Աշխատանքային հասկացություններ՝ **119**. բնական թվերի համեմատության «կարգավորում և տարբերություն» բաժինը երկու ինքնուրույն գաղափար է։
- Շեմն անցնում է **95/119** հասկացություն; **24/119**-ը պահանջում է վերանայում. 17 բաժնում բացակայում է քայլային օրինակ, 8-ում՝ ստուգիչ հարց, իսկ նշված բարդ բաժնի երկու գաղափարն էլ չունեն ստուգիչ։
- Նոր հաստատված կրիտիկական մաթեմատիկական սխալ՝ **0**։ Սա չի փոխարինում ուսուցչի հաստատմանը կամ սպառիչ runtime նմուշառմանը։
- Նախորդ մանրամասն նյութեր՝ docs/fractions-review.md, docs/geometry-review.md, docs/audits/natural-numbers-01-place-value.md, docs/audits/natural-numbers-02-comparison.md։

## Իրական գույքագրում

| Դաս-ID | Վերնագիր | Մոդուլ | րոպե | Տես. | Օր. | Ստ. | Դիագրամ | Լաբ./առաք. | Կաղ. | Թեստ | Զեկույց |
|---|---|---|---:|---:|---:|---:|---:|---|---:|---:|---|
| fractions-01-fraction-basics | Սովորական կոտորակներ․ կարդալ, կառուցել և համեմատել | fractions | 20 | 3 | 3 | 3 | 3 | fraction-builder/3 | 8 | 8 | audits/fractions-01-fraction-basics.md |
| fractions-02-equivalent-fractions | Հավասար կոտորակներ և կրճատում | fractions | 30 | 4 | 4 | 4 | 4 | fraction-equivalence/3 | 3 | 4 | audits/fractions-02-equivalent-fractions.md |
| fractions-03-comparing-fractions | Տարբեր հայտարարներով կոտորակների համեմատում | fractions | 25 | 2 | 2 | 2 | 2 | fraction-builder/3 | 3 | 4 | audits/fractions-03-comparing-fractions.md |
| fractions-04-mixed-numbers | Խառը թվեր | fractions | 30 | 4 | 4 | 4 | 4 | mixed-number/3 | 3 | 5 | audits/fractions-04-mixed-numbers.md |
| fractions-05-addition-subtraction | Կոտորակների գումարում և հանում | fractions | 30 | 4 | 4 | 4 | 4 | fraction-operations/3 | 6 | 5 | audits/fractions-05-addition-subtraction.md |
| fractions-06-multiplication-division | Կոտորակների բազմապատկում և բաժանում | fractions | 35 | 3 | 3 | 3 | 3 | fraction-operations/3 | 4 | 4 | audits/fractions-06-multiplication-division.md |
| fractions-07-fraction-of-number | Թվի կոտորակային մասը և ամբողջի գտնելը | fractions | 35 | 2 | 2 | 2 | 2 | fraction-builder/3 | 4 | 4 | audits/fractions-07-fraction-of-number.md |
| geometry-01-lines-rays-segments | Կետ, ուղիղ, հատված, ճառագայթ և կոորդինատային ճառագայթ | geometry | 25 | 2 | 2 | 2 | 2 | number-line/3 | 10 | 9 | audits/geometry-01-lines-rays-segments.md |
| geometry-02-angles-lines-relations | Անկյուններ, անկյունների չափում և կառուցում | geometry | 45 | 5 | 5 | 5 | 6 | angle-builder/3 | 11 | 10 | audits/geometry-02-angles-lines-relations.md |
| geometry-03-parallel-perpendicular-lines | Զուգահեռ և ուղղահայաց ուղիղներ | geometry | 35 | 4 | 4 | 4 | 4 | geometry-explorer/2 | 5 | 7 | audits/geometry-03-parallel-perpendicular-lines.md |
| geometry-03-triangles-quadrilaterals-circle | Բեկյալ, բազմանկյուններ, եռանկյուններ և շրջանագիծ | geometry | 35 | 5 | 5 | 5 | 7 | geometry-explorer/3 | 12 | 12 | audits/geometry-03-triangles-quadrilaterals-circle.md |
| geometry-04-perimeter-and-area | Ուղղանկյան և քառակուսու պարագիծն ու մակերեսը | geometry | 30 | 6 | 6 | 6 | 6 | area-grid/4 | 13 | 10 | audits/geometry-04-perimeter-and-area.md |
| measurement-01-length-units | Չափման միավորներ․ երկարություն, զանգված, ժամանակ, մակերես | measurement | 50 | 8 | 8 | 8 | 8 | unit-converter/3 | 25 | 19 | audits/measurement-01-length-units.md |
| measurement-02-truth-statements-data-collection | Ճշմարիտ և ոչ ճշմարիտ դատողություններ․ տվյալների հավաքում | measurement | 30 | 2 | 2 | 2 | 2 | data-graph/3 | 4 | 4 | audits/measurement-02-truth-statements-data-collection.md |
| measurement-03-tables-and-diagrams | Աղյուսակներ, սյունակային և շրջանային դիագրամներ | measurement | 35 | 3 | 3 | 3 | 3 | data-graph/3 | 4 | 4 | audits/measurement-03-tables-and-diagrams.md |
| natural-numbers-01-place-value | Բազմանիշ թվեր, կարգեր և կարգային գումարելիներ | natural-numbers | 30 | 5 | 5 | 5 | 4 | place-value/4 | 12 | 10 | audits/natural-numbers-01-place-value.md |
| natural-numbers-02-comparison | Բնական թվերի համեմատումը և կարգավորումը | natural-numbers | 25 | 3 | 2 | 2 | 2 | number-line/4 | 12 | 10 | audits/natural-numbers-02-comparison.md |
| natural-numbers-03-rounding-and-numerals | Թվերի կլորացումը և հռոմեական/հայկական թվագրությունը | natural-numbers | 30 | 4 | 3 | 4 | 3 | number-line/3 | 15 | 12 | audits/natural-numbers-03-rounding-and-numerals.md |
| operations-01-order-of-operations | Գործողությունների կարգը արտահայտություններում և բաշխական օրենքը | operations | 30 | 6 | 6 | 6 | 6 | order-of-operations/4 | 12 | 10 | audits/operations-01-order-of-operations.md |
| operations-02-addition-subtraction | Գումարում և հանում բնական թվերով | operations | 25 | 4 | 2 | 2 | 3 | number-line/3 | 7 | 10 | audits/operations-02-addition-subtraction.md |
| operations-03-addition-multiplication-properties | Գումարման և բազմապատկման հատկությունները | operations | 25 | 5 | 3 | 3 | 3 | equalizer/3 | 9 | 10 | audits/operations-03-addition-multiplication-properties.md |
| operations-04-multiplication-and-estimation | Բազմապատկում և գնահատում | operations | 30 | 5 | 3 | 5 | 4 | area-grid/3 | 9 | 10 | audits/operations-04-multiplication-and-estimation.md |
| operations-05-division-remainder-unknowns | Բաժանում, մնացորդ և անհայտ բաղադրիչ | operations | 30 | 5 | 3 | 5 | 2 | path-builder/3 | 9 | 10 | audits/operations-05-division-remainder-unknowns.md |
| operations-06-divisibility-divisors-multiples | Բաժանելիություն, բաժանարարներ և բազմապատիկներ | operations | 30 | 5 | 2 | 5 | 2 | error-spotter/3 | 9 | 10 | audits/operations-06-divisibility-divisors-multiples.md |
| part-whole-01-equalizing | Մասեր, ամբողջ և հավասարեցում | part-whole-modeling | 25 | 6 | 6 | 6 | 6 | equalizer/3 | 14 | 10 | audits/part-whole-01-equalizing.md |
| part-whole-02-parts-and-path | «Անգամ» կապը և ճանապարհի մասերը | part-whole-modeling | 25 | 4 | 2 | 2 | 3 | path-builder/3 | 12 | 10 | audits/part-whole-02-parts-and-path.md |
| part-whole-03-checking-solutions | Ստուգիր լուծումը․ գտիր սխալ քայլը | part-whole-modeling | 25 | 3 | 3 | 2 | 2 | error-spotter/3 | 9 | 10 | audits/part-whole-03-checking-solutions.md |
| part-whole-04-parts-half-and-whole | Մասեր, կես և ամբողջ | part-whole-modeling | 25 | 5 | 3 | 5 | 4 | fraction-builder/3 | 9 | 10 | audits/part-whole-04-parts-half-and-whole.md |

## Կարգավիճակներ

- **Ընդունելի է** — բոլոր գնահատվող հասկացությունները անցնում են ≥8/10 շեմը, 0 բաղադրիչ չունեն և հաստատված կրիտիկական սխալ չկա; ուսուցչի վերջնական հաստատումը պարտադիր է։
- **Վերանայում է պահանջվում** — առնվազն մեկ հասկացություն ունի 0 բաղադրիչ, <8 միավոր կամ բաց հարց, որը խանգարում է վստահելի ընդունմանը։
- **Անբավարար տվյալներ** — կիրառելի է անհասանելի աղբյուրի դեպքում. այդպիսի դաս չի եղել, բայց browser QA չի կատարվել։

## Ընդհանուր կարգավիճակների մատյան

Այս աղյուսակը կիրառում է նոր աշխատանքային կարգավիճակները։ `in-progress`-ը նշանակում է՝ ստատիկ ուսումնասիրություն կատարվել է կամ շարունակվում է, բայց չի կարող ներկայացվել որպես վերջնական անցում։ `passed`, `teacher-review` և `accepted` արժեքներ դեռ չեն տրվել ոչ մի դասի, քանի որ browser-ի կրկնակի ստուգում և ուսուցչի հաստատում չեն կատարվել։

| Դասի ID | Մաթեմատիկա | Ծրագիր | Մանկավարժություն | Ինտերակտիվություն | Տեխնիկա | Ուսուցիչ |
|---|---|---|---|---|---|---|
| fractions-01-fraction-basics | in-progress | issues-found | in-progress | in-progress | in-progress | not-started |
| fractions-02-equivalent-fractions | in-progress | in-progress | in-progress | in-progress | in-progress | not-started |
| fractions-03-comparing-fractions | in-progress | in-progress | in-progress | in-progress | in-progress | not-started |
| fractions-04-mixed-numbers | in-progress | in-progress | in-progress | in-progress | in-progress | not-started |
| fractions-05-addition-subtraction | in-progress | in-progress | in-progress | in-progress | in-progress | not-started |
| fractions-06-multiplication-division | in-progress | in-progress | in-progress | in-progress | in-progress | not-started |
| fractions-07-fraction-of-number | in-progress | in-progress | in-progress | in-progress | in-progress | not-started |
| geometry-01-lines-rays-segments | in-progress | issues-found | in-progress | in-progress | in-progress | not-started |
| geometry-02-angles-lines-relations | in-progress | issues-found | in-progress | in-progress | in-progress | not-started |
| geometry-03-parallel-perpendicular-lines | in-progress | issues-found | in-progress | in-progress | in-progress | not-started |
| geometry-03-triangles-quadrilaterals-circle | in-progress | issues-found | in-progress | in-progress | in-progress | not-started |
| geometry-04-perimeter-and-area | in-progress | issues-found | in-progress | in-progress | in-progress | not-started |
| measurement-01-length-units | in-progress | issues-found | in-progress | in-progress | in-progress | not-started |
| measurement-02-truth-statements-data-collection | in-progress | in-progress | in-progress | in-progress | in-progress | not-started |
| measurement-03-tables-and-diagrams | in-progress | in-progress | in-progress | in-progress | in-progress | not-started |
| natural-numbers-01-place-value | issues-found | issues-found | in-progress | in-progress | in-progress | not-started |
| natural-numbers-02-comparison | issues-found | issues-found | corrections-needed | in-progress | in-progress | not-started |
| natural-numbers-03-rounding-and-numerals | in-progress | issues-found | corrections-needed | in-progress | in-progress | not-started |
| operations-01-order-of-operations | in-progress | issues-found | in-progress | in-progress | in-progress | not-started |
| operations-02-addition-subtraction | in-progress | issues-found | corrections-needed | in-progress | in-progress | not-started |
| operations-03-addition-multiplication-properties | in-progress | issues-found | corrections-needed | in-progress | in-progress | not-started |
| operations-04-multiplication-and-estimation | in-progress | issues-found | corrections-needed | in-progress | in-progress | not-started |
| operations-05-division-remainder-unknowns | in-progress | issues-found | corrections-needed | in-progress | in-progress | not-started |
| operations-06-divisibility-divisors-multiples | in-progress | issues-found | corrections-needed | in-progress | in-progress | not-started |
| part-whole-01-equalizing | in-progress | issues-found | in-progress | in-progress | in-progress | not-started |
| part-whole-02-parts-and-path | in-progress | issues-found | corrections-needed | in-progress | in-progress | not-started |
| part-whole-03-checking-solutions | in-progress | issues-found | corrections-needed | in-progress | in-progress | not-started |
| part-whole-04-parts-half-and-whole | in-progress | issues-found | corrections-needed | in-progress | in-progress | not-started |

## Կառուցվածքային և տեխնիկական եզրակացություններ

- Lesson/module ID-ների կրկնություն ու module հղման խզում չի հայտնաբերվել։ Մի քանի section անուն կրկնվում է տարբեր դասերում, բայց runtime uniqueness-ը նույն դասի սահմաններում է (AUD-026)։
- Օգտագործվող բոլոր 15 lab type-երը registry-ում գրանցված են; registry-ում կան չօգտագործվող renderer-ներ, ինչը սխալ չէ։
- Անվավեր JSON-ը loader-ը բաց է թողնում և միայն console.warn-ով հայտնում է (AUD-024)։
- Curriculum map-ի 3–5 թեստային հարցի ուղեցույցը գերազանցված է 20 դասում (AUD-025)։

## Սկզբնական աուդիտի ավարտվածություն

| Ցուցիչ | Քանակ |
|---|---:|
| Աուդիտված դասեր | 28/28 |
| Անհատական զեկույցներ | 28/28 |
| Գնահատված հասկացություններ | 119 |
| Շեմը անցած հասկացություններ | 95 |
| Վերանայում պահանջող հասկացություններ | 24 |
| Հաստատված կրիտիկական խնդիրներ | 0 |
| Բարձր/միջին/ցածր խնդիրների հաշվարկային միավորներ | 24 / 6 / 10 |

Մանրամասն խնդիրները՝ docs/lesson-audit-findings.md։

## 2026-12-15 · Բարձր խստության խնդիրների փակման հավելում

- Ուղղվել են 10 աուդիտված դասերի բարձր խստության բոլոր բաց ուսուցողական օղակները. ավելացվել է 17 քայլային օրինակ և 8 check-in օբյեկտ։ Բնական թվերի համեմատության դասում ավելացվել է նաև թվերի դասավորման սխեմատիկ մոդել, ուղղվել է `choose-descending-row` feedback-ը։
- Վերագնահատվել է 24 ազդված հասկացություն. բոլորը ստանում են առնվազն 9/10, ոչ մեկը զրոյական բաղադրիչ չունի, և կրիտիկական սխալ չկա։ Արդյունքը վերաբերում է միայն վերանայված հասկացություններին, ոչ թե դասընթացի բոլոր բաց միջին/ցածր դիտարկումներին։
- Աղբյուրների վերահաշվարկով մնացած 9 դասերի 21 բաժնում լրացում էր պետք։ Հանձնարարականի 22 թիվը ստացվում է, երբ դրան գումարվում է նաև `natural-numbers-02-comparison`-ի `number-line-order` բաժինը՝ առանձին `ordering-and-difference` ուղղումից դուրս։ Ընդհանուրն այդպիսով 23 ազդված բաժին է՝ համաձայն սկզբնական մատյանի 17/8/2 հաշվարկի։
- Վավերացում՝ փոփոխված 10 JSON ֆայլերը parse են եղել, check-in-ների ճիշտ պատասխաններն ու feedback-ը և օրինակների հաշվարկները վերաստուգվել են, `npm run typecheck` և `npm run build` հաջողվել են։ Թիրախային browser smoke test-ը հաստատել է 17 նոր օրինակի ցուցադրումը և 8 նոր check-in-ների ճիշտ feedback-ը. ամբողջական/responsive browser QA չի կատարվել։
- Շրջանակը փակված է վերանայված բարձր խնդիրներով. մնացած միջին/ցածր խնդիրները և AUD-024-ը չեն փոփոխվել։
