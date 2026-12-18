---
name: teacher-md-to-lesson-json
description: Converts a school teacher's Armenian Markdown lesson draft into a valid, schema-compliant JSON lesson file for the 5th-grade interactive mathematics textbook ("Մաթեմատիկա 5"). Use whenever the user provides a teacher's lesson outline or Markdown draft and asks to generate, convert, or add a new lesson JSON to `src/data/lessons/`.
---

# Դասատուի Markdown դասի վերածում համակարգի JSON ֆայլի

Այս հմտությունը ուղղորդում է ԱԲ գործակալին՝ վերցնելու ուսուցչի կողմից պարզ հայերենով գրված դասի նկարագրությունը (`.md`) և վերածելու այն `src/data/lessons/<lesson-id>.json` լիարժեք, ինքնաբավ և վավերական ֆայլի՝ առանց TypeScript/UI կոդը փոխելու[cite: 3]։

## 1. Գործընթացը քայլ առ քայլ

1. **Կարդալ և վերլուծել դասատուի Markdown տեքստը.** առանձնացնել թեման (`moduleId`), դասի հերթական համարը (`order`), վերնագիրը, ուսումնական նպատակները, տեսական բաժինները, յուրաքանչյուր բաժնին վերաբերող ինտերակտիվ փորձ/մոդելի գաղափարները, վարժությունների տեսակները և թեստային հարցերը[cite: 3]։
2. **Ստուգել համատեղելիությունը նախագծի սխեմայի հետ.** համոզվել, որ `moduleId`-ն համընկնում է գոյություն ունեցող թեմաներից մեկին (`natural-numbers`, `operations`, `part-whole-modeling`, `fractions`, `geometry`, `measurement`) կամ ստեղծել համապատասխան `src/data/modules/<order>-<module-id>.json` ֆայլը, եթե դա նոր թեմա է[cite: 3]։
3. **Արտածել և հարստացնել JSON-ը.** ուսուցչի բովանդակությունը տեղադրել համապատասխան JSON դաշտերում՝ ավելացնելով inline SVG կամ `segment-model` գծագրեր, տեսության համապատասխան բաժնի `interactive[]` բլոկները՝ իրենց `goal`/`instruction`/`lab` կոնֆիգուրացիայով և պարամետրային վարժությունների կաղապարներ[cite: 3]։
4. **Ինքնաստուգում (Validation).** մինչև ֆայլը պահպանելը ստուգել բոլոր տեխնիկական սահմանափակումները և, հնարավորության դեպքում, աշխատեցնել `npm run typecheck`, `npm test` կամ `npm run build`[cite: 3]։

## 2. Պարտադիր տեխնիկական կանոններ (Validation Guardrails)

Յուրաքանչյուր գեներացված `src/data/lessons/<lesson-id>.json` պետք է խստորեն բավարարի հետևյալ պահանջներին[cite: 3].

- **Հիմնական դաշտեր.** `id` (եզակի լատինատառ `kebab-case`), `moduleId`, `order` (դրական ամբողջ թիվ), `title`, `description`, `theory` (առնվազն 1 բաժին), `generator` (առնվազն 1 կաղապար), `test` (առնվազն 1 հարց)[cite: 3]։ Նոր դասերում վերին մակարդակի `lab` մի՛ դիր․ ինտերակտիվ փորձը տեղադրիր `theory[].interactive[]`-ում։ Հին `lab` դաշտը ընդունվում է միայն հետհամատեղելիության համար։
- **Տեսություն (`theory[]`).**
  - Պարտադիր են՝ `id`, `title`, `paragraphs`[cite: 3]։
  - Ոչ պարտադիր, բայց խիստ ցանկալի են՝ `bullets`, `rule`, `callout` (`kind`: `"pitfall" | "tip" | "story"`), `workedExample`, `checkIn` (ուղիղ մեկ `"correct": true` տարբերակով) և `diagrams`[cite: 3]։
  - Ինտերակտիվ փորձը տեղադրվում է այն բաժնի `interactive[]`-ում, որի հասկացությանը վերաբերում է, ոչ թե առանձին էջում կամ ներդիրում[cite: 3]։
  - Եթե գծագիրը `inline-svg` է, `svg` տողը պետք է սկսվի `<svg`-ով, չպարունակի `<script>` պիտակ և օգտագործի միայն մեկ չակերտներ (`'`) ատրիբուտների ներսում[cite: 3]։
- **Ինտերակտիվ բլոկ (`theory[].interactive[]`).**
  - Յուրաքանչյուր բլոկ ունի եզակի `id` ամբողջ դասի մեջ, `kind` (`interactive-model`, `exploration`, `guided-experiment` կամ `prediction`), հստակ `goal`, կարճ `instruction`, ըստ ցանկության `conclusion` և `guidingQuestion`, և `lab` կոնֆիգուրացիա[cite: 3]։
  - Ընտրել թեմային համապատասխան մոդելատիպ 18 աջակցվողներից՝ `equalizer`, `path-builder`, `place-value`, `number-line`, `fraction-builder`, `area-grid`, `order-of-operations`, `unit-converter`, `error-spotter`, `fraction-equivalence`, `mixed-number`, `angle-builder`, `geometry-builder`, `circle-builder`, `geometry-explorer`, `data-graph`, `clock-time`, `fraction-operations`[cite: 3]։
  - Ուսումնականորեն հիմնավորված դեպքում ավելացնել 2–3 փորձի քայլ (`missions`)՝ հստակ `prompt`, `hint` և վավեր `checks` կանոններով (`totalEquals`, `allEqual`, `diffEquals`, `valueEquals`, `fractionEquals`, `rectMeasures`, `resultEquals`, `hasParentheses`, `operatorAt`, `convertedEquals`, `unitSelected`, `errorStepEquals`, `scenarioSelected` և այլն)։ Մի՛ ավելացրու քայլեր միայն քանակի համար[cite: 3]։
- **Վարժությունների գեներատոր (`generator.templates[]`).**
  - Յուրաքանչյուր կաղապար պետք է ունենա եզակի `id`, `label`, `variables`, `prompt`, `hints` (ուղիղ **2** հուշում), `solutionSteps` (առնվազն 1 քայլ)[cite: 3]։
  - `derived` փոփոխականները կարող են հղվել միայն իրենցից **վերև** սահմանված փոփոխականներին[cite: 3]։
  - Արտահայտություններում օգտագործել միայն թվեր, `+`, `-`, `*`, `/`, `%` և փակագծեր (չօգտագործել JavaScript-ի պայմանական `? :` կամ ֆունկցիաներ)[cite: 3]։
  - Բաժանում պարունակող կաղապարներում ապահովել ամբողջ թվային արդյունք (օրինակ՝ ստեղծել քանորդն ու բաժանարարը և բաժանելին հաշվել բազմապատկմամբ, կամ կիրառել `constraints.divisibleBy`)[cite: 3]։
  - Բոլոր `{{փոփոխական}}`-ները պետք է սահմանված լինեն `variables`-ում[cite: 3]։
- **Թեստ (`test[]`).**
  - Յուրաքանչյուր հարց ունի `id`, `prompt` և առնվազն 2 `options`[cite: 3]։
  - Ուղիղ **մեկ** տարբերակ պետք է ունենա `"correct": true`[cite: 3]։
  - Բոլոր տարբերակների համար `explanation` դաշտը **պարտադիր** է (սխալ տարբերակներում բացատրել աշակերտի հնարավոր սխալի պատճառը)[cite: 3]։

## 3. Թարգմանության քարտեզ (Դասատուի Markdown → JSON)

| Դասատուի Markdown բաժին | JSON դաշտ | Նշումներ |
| --- | --- | --- |
| `# Դասի վերնագիրը` | `title` | Պահպանել գրագետ հայերեն ձևակերպումը |
| `Թեմա (moduleId)` / `Հերթական համար` | `moduleId`, `order` | Ստուգել գործող `moduleId`-ների ցանկը[cite: 3] |
| `Ի՞նչ կկարողանա անել աշակերտը` | `objectives[]` | Ցուցակի կետերը վերածել տողերի զանգվածի[cite: 3] |
| `Տեսություն -> Բաժին N` | `theory[]` | Յուրաքանչյուր ենթաբաժին դառնում է առանձին օբյեկտ[cite: 3] |
| `Հիմնական կանոն` | `theory[].rule` | Առանձնացված կանոնի բլոկ[cite: 3] |
| `Ուշադրություն` | `theory[].callout` | Ընտրել `kind`: `"pitfall"`, `"tip"` կամ `"story"`[cite: 3] |
| `Քայլ առ քայլ օրինակ` | `theory[].workedExample` | Բաժանել `problem`, `steps[]` և `conclusion` դաշտերի[cite: 3] |
| `Կարճ հարց տեսության մեջ` | `theory[].checkIn` | Թարգմանել `prompt` և `options[]` (`feedback` դաշտով)[cite: 3] |
| `Գծագրի գաղափար` | `theory[].diagrams[]` | Կառուցել մաքուր `inline-svg` կամ `segment-model`[cite: 3] |
| `Ինտերակտիվ փորձարկում` (տեսության բաժնի ներսում) | `theory[].interactive[]` (`goal`, `instruction`, `lab`, `lab.missions[]`) | Բլոկը տեղադրել տվյալ բաժնի մեջ, ընտրել համապատասխան `kind`-ը և `lab.type`-ը[cite: 3] |
| `Վարժությունների տեսակներ` | `generator.templates[]` | Ֆիքսված թվերը փոխարինել `int`/`pick`/`derived` փոփոխականներով[cite: 3] |
| `Ինքնաստուգման թեստ` | `test[]` | Ստուգել, որ ամեն տարբերակ ունենա `explanation`[cite: 3] |

## 4. Լեզվական և մանկավարժական չափանիշներ

- Չփոխել ուսուցչի բերած մաթեմատիկական տերմիններն ու հայերեն ձևակերպումները, եթե դրանք սխալ չեն. պարզապես հղկել կետադրությունն ու հստակությունը։
- Չթողնել անգլերեն UI տեքստեր JSON-ի տեսանելի դաշտերում (`title`, `prompt`, `hints`, `explanation`, `label`)։
- Եթե ուսուցիչը գրել է միայն 1 հուշում վարժության համար, ինքնուրույն լրացնել երկրորդը՝ պահպանելով աստիճանական ուղղորդման սկզբունքը (1-ին հուշում՝ ընդհանուր մոտեցում, 2-րդ հուշում՝ կոնկրետ քայլ)[cite: 3]։
