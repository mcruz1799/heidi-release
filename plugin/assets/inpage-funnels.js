/* heidi-asset:begin funnels */
/*
 * Heidi in-page funnels. Needs heidi-core.js loaded first. Run on the sub-account's tab (top frame,
 * /v2/location/<id>/..., NOT the page builder: an open builder saves its own copy over ours).
 * DRAFT ONLY: nothing here publishes a page or touches domains. Publishing is the customer's click.
 *
 *   await heidiFunnel.list(locationId)
 *   await heidiFunnel.createFunnel({ locationId, name })
 *   await heidiFunnel.addStep({ locationId, funnelId, name, path })        creates the step's page
 *   await heidiFunnel.pages(locationId, funnelId)
 *   await heidiFunnel.saveHeadlinePage({ locationId, funnelId, pageId, headline })
 *   await heidiFunnel.saveButtonPage({ locationId, funnelId, pageId, headline, button: { text, url } })   headline + link button
 *   await heidiFunnel.saveImagePage({ locationId, funnelId, pageId, headline, image: { url, alt } })   headline + image (https URL, no upload)
 *   await heidiFunnel.saveFormPage({ locationId, funnelId, pageId, headline, form: { formId } })   headline + form embed (existing form)
 *   await heidiFunnel.savePage({ locationId, funnelId, pageId, pageData, confirmed })   raw builder pageData
 *   await heidiFunnel.readPage(pageId)
 *
 * A page that already has saved content is only replaced with confirmed: true (customer's OK).
 * Only the heading and the link button (Visit website action) are proven; other elements need one captured builder save each.
 */
(() => {
  const H = window.__heidi;
  if (!H || H.version !== 1) throw new Error('Load heidi-core.js first (its own javascript_tool call), then this asset.');
  const { api, guard, ID, pollUntil, receipt, needConfirm } = H;
  // builder pageData for: section > 1-column row > column > heading. Placeholders are filled per page.
  const PAGE_TPL = {"sections":[{"id":"section-vPrgCJpfKg","metaData":{"id":"section-vPrgCJpfKg","type":"section","child":["row-z03KMCj-de"],"class":{"width":{"value":"fullSection"},"entranceAnimation":{"value":null},"animationScale":{"value":1},"animationDuration":{"value":1},"animationDelay":{"value":0},"animationEasing":{"value":"linear"},"disableAnimationsOnMobile":{"value":true}},"styles":{"boxShadow":{"value":"none"},"paddingLeft":{"unit":"px","value":0},"paddingRight":{"value":0,"unit":"px"},"paddingBottom":{"unit":"px","value":20},"paddingTop":{"unit":"px","value":20},"marginTop":{"unit":"px","value":0},"marginBottom":{"unit":"px","value":0},"marginLeft":{"unit":"px","value":0},"marginRight":{"unit":"px","value":0},"backgroundColor":{"value":"var(--transparent)"},"background":{"value":"none"},"backdropFilter":{"value":"none"},"borderColor":{"value":"var(--black)"},"borderWidth":{"value":"0px"},"borderStyle":{"value":"none"},"borderRadius":{"value":"0px"}},"extra":{"sticky":{"value":"noneSticky"},"visibility":{"value":{"hideDesktop":false,"hideTablet":false,"hideMobile":false}},"bgImage":{"value":{"mediaType":"image","url":"","opacity":"1","options":"bgCover","svgCode":"","videoUrl":"","videoThumbnail":"","videoLoop":true}},"allowRowMaxWidth":{"value":false},"customClass":{"value":[]},"elementScreenshot":{"value":[]}},"wrapper":{},"meta":"section","tagName":"c-section","title":"Section","tabletStyles":{},"tabletWrapper":{},"mobileStyles":{},"mobileWrapper":{},"classStr":"fullSection"},"elements":[{"id":"row-z03KMCj-de","type":"row","child":["col-BC29ijDlaq"],"class":{"alignRow":{"value":"row-align-center"},"entranceAnimation":{"value":null},"animationScale":{"value":1},"animationDuration":{"value":1},"animationDelay":{"value":0},"animationEasing":{"value":"linear"},"disableAnimationsOnMobile":{"value":true}},"styles":{"boxShadow":{"value":"none"},"paddingLeft":{"value":5,"unit":"px"},"paddingRight":{"value":5,"unit":"px"},"paddingTop":{"value":10,"unit":"px"},"paddingBottom":{"value":10,"unit":"px"},"backgroundColor":{"value":"var(--transparent)"},"background":{"value":"none"},"backdropFilter":{"value":"none"},"borderColor":{"value":"var(--black)"},"borderWidth":{"value":"0px"},"borderStyle":{"value":"none"},"borderRadius":{"value":"0px"}},"extra":{"visibility":{"value":{"hideDesktop":false,"hideTablet":false,"hideMobile":false}},"bgImage":{"value":{"mediaType":"image","url":"","opacity":"1","options":"bgCover","svgCode":"","videoUrl":"","videoThumbnail":"","videoLoop":true}},"rowWidth":{"value":100,"unit":"%"},"customClass":{"value":[]}},"wrapper":{"marginTop":{"unit":"px","value":0},"marginBottom":{"unit":"px","value":0},"marginLeft":{"unit":"","value":"auto"},"marginRight":{"unit":"","value":"auto"}},"tagName":"c-row","meta":"row","tabletStyles":{},"tabletWrapper":{},"mobileStyles":{},"mobileWrapper":{},"title":"1 Column Row","classStr":"row-align-center"},{"id":"col-BC29ijDlaq","type":"col","child":["heading-Im-kMh62Qg"],"class":{"entranceAnimation":{"value":null},"animationScale":{"value":1},"animationDuration":{"value":1},"animationDelay":{"value":0},"animationEasing":{"value":"linear"},"disableAnimationsOnMobile":{"value":true},"nestedColumn":{"value":""}},"styles":{"boxShadow":{"value":"none"},"paddingLeft":{"value":5,"unit":"px"},"paddingRight":{"value":5,"unit":"px"},"paddingTop":{"value":10,"unit":"px"},"paddingBottom":{"value":10,"unit":"px"},"backgroundColor":{"value":"var(--transparent)"},"background":{"value":"none"},"backdropFilter":{"value":"none"},"width":{"value":100,"unit":"%"},"borderColor":{"value":"var(--black)"},"borderWidth":{"value":"0px"},"borderStyle":{"value":"none"},"borderRadius":{"value":"0px"}},"extra":{"visibility":{"value":{"hideDesktop":false,"hideTablet":false,"hideMobile":false}},"bgImage":{"value":{"mediaType":"image","url":"","opacity":"1","options":"bgCover","svgCode":"","videoUrl":"","videoThumbnail":"","videoLoop":true}},"columnLayout":{"value":"column"},"justifyContentColumnLayout":{"value":"center"},"alignContentColumnLayout":{"value":"inherit"},"forceColumnLayoutForMobile":{"value":true},"customClass":{"value":[]},"elementVersion":{"value":2}},"wrapper":{"marginLeft":{"unit":"px","value":0},"marginRight":{"unit":"px","value":0},"marginTop":{"unit":"px","value":0},"marginBottom":{"unit":"px","value":0}},"tagName":"c-column","meta":"col","tabletStyles":{},"tabletWrapper":{},"mobileStyles":{},"mobileWrapper":{},"title":"1st Column","noOfColumns":1},{"extra":{"nodeId":"cheading-Im-kMh62Qg","visibility":{"value":{"hideDesktop":false,"hideTablet":false,"hideMobile":false}},"text":{"value":"<h1>Add a Title Here</h1>"},"mobileFontSize":{"value":48,"unit":"px"},"desktopFontSize":{"value":48,"unit":"px"},"typography":{"value":"var(--headlinefont)"},"inlineTypographies":{"value":[]},"icon":{"value":{"name":"","unicode":"","fontFamily":"","svg":"","size":""}},"customClass":{"value":[]},"elementVersion":{"value":2}},"class":{"entranceAnimation":{"value":null},"animationScale":{"value":1},"animationDuration":{"value":1},"animationDelay":{"value":0},"animationEasing":{"value":"linear"}},"styles":{"backgroundColor":{"value":"var(--transparent)"},"color":{"value":"var(--text-color)"},"inlineColors":{"value":[]},"boldTextColor":{"value":"var(--text-color)"},"italicTextColor":{"value":"var(--text-color)"},"underlineTextColor":{"value":"var(--text-color)"},"linkTextColor":{"value":"var(--link-color)"},"iconColor":{"value":"var(--text-color)"},"fontFamily":{"value":""},"fontWeight":{"value":"normal","desktop":"700"},"boxShadow":{"value":"none"},"paddingLeft":{"unit":"px","value":0},"paddingRight":{"value":0,"unit":"px"},"paddingTop":{"unit":"px","value":0},"paddingBottom":{"unit":"px","value":0},"opacity":{"value":"1"},"textShadow":{"value":"none"},"borderColor":{"value":"var(--black)"},"borderWidth":{"value":"0px"},"borderStyle":{"value":"none"},"borderRadius":{"value":"0px"},"lineHeight":{"value":1.3,"unit":"em"},"textTransform":{"value":"none"},"letterSpacing":{"value":"0","unit":"px"},"textAlign":{"value":"center"}},"wrapper":{"marginTop":{"unit":"px","value":0},"marginBottom":{"unit":"px","value":0},"marginLeft":{"unit":"px","value":0},"marginRight":{"unit":"px","value":0},"width":{"value":"auto","unit":""},"height":{"value":"auto","unit":""}},"customCss":[],"tabletStyles":{},"tabletWrapper":{},"mobileStyles":{},"mobileWrapper":{},"id":"heading-Im-kMh62Qg","type":"element","child":[],"meta":"heading","tagName":"c-heading","title":"Headline","tag":"h1"}],"sequence":0,"pageId":"__PAGE__","funnelId":"__FUNNEL__","locationId":"__LOC__","general":{"colors":[{"label":"Transparent","value":"transparent"},{"label":"Black","value":"#000000"}],"fontsForPreview":["'Inter'"],"rootVars":{"--inter":"'Inter'","--transparent":"transparent","--black":"#000000"},"sectionStyles":":root{--inter:'Inter';--transparent:transparent;--black:#000000}.hl_page-preview--content .section-vPrgCJpfKg{box-shadow:none;padding:20px 0;margin:0;background-color:var(--transparent);backdrop-filter:none;border-color:var(--black);border-width:0;border-style:none;border-radius:0}.hl_page-preview--content .row-z03KMCj-de{margin:0 auto;padding:10px 5px;backdrop-filter:none;width:100%}.hl_page-preview--content .cheading-Im-kMh62Qg,.hl_page-preview--content .col-BC29ijDlaq,.hl_page-preview--content .row-z03KMCj-de{background-color:var(--transparent);box-shadow:none;border-color:var(--black);border-width:0;border-style:none;border-radius:0}.hl_page-preview--content .col-BC29ijDlaq{padding:10px 5px;backdrop-filter:none;width:100%;margin:0}.hl_page-preview--content #heading-Im-kMh62Qg{margin:0;width:auto;height:auto}.hl_page-preview--content .cheading-Im-kMh62Qg{font-family:var(--headlinefont);color:var(--text-color);icon-color:var(--text-color);font-weight:400;padding:0;opacity:1;text-shadow:none;line-height:1.3em;text-transform:none;letter-spacing:0;text-align:center}#section-vPrgCJpfKg>.inner{max-width:1170px}@media (max-width:1024px){#section-vPrgCJpfKg{animation:none!important}}.--mobile #row-z03KMCj-de,.--mobile #section-vPrgCJpfKg{animation:none!important}@media (max-width:1024px){#row-z03KMCj-de{animation:none!important}}#col-BC29ijDlaq>.inner{flex-direction:column;justify-content:center;align-items:inherit;flex-wrap:nowrap}@media (max-width:1024px){#col-BC29ijDlaq{animation:none!important}}.--mobile #col-BC29ijDlaq{animation:none!important}.heading-Im-kMh62Qg{font-weight:700}.heading-Im-kMh62Qg a,.heading-Im-kMh62Qg a *{color:var(--link-color);text-decoration:none}.heading-Im-kMh62Qg a u,.heading-Im-kMh62Qg a:hover{text-decoration:underline}.heading-Im-kMh62Qg a s{text-decoration:line-through}@media screen and (min-width:0px) and (max-width:767px){.heading-Im-kMh62Qg h1,.heading-Im-kMh62Qg h2,.heading-Im-kMh62Qg h3,.heading-Im-kMh62Qg h4,.heading-Im-kMh62Qg h5,.heading-Im-kMh62Qg h6,.heading-Im-kMh62Qg ul li,.heading-Im-kMh62Qg.text-output{font-size:48px!important;font-weight:700}}@media screen and (min-width:768px) and (max-width:10000px){.heading-Im-kMh62Qg h1,.heading-Im-kMh62Qg h2,.heading-Im-kMh62Qg h3,.heading-Im-kMh62Qg h4,.heading-Im-kMh62Qg h5,.heading-Im-kMh62Qg h6,.heading-Im-kMh62Qg ul li,.heading-Im-kMh62Qg.text-output{font-size:48px!important;font-weight:700}}.heading-Im-kMh62Qg.text-output h1:first-child:before,.heading-Im-kMh62Qg.text-output h2:first-child:before,.heading-Im-kMh62Qg.text-output h3:first-child:before,.heading-Im-kMh62Qg.text-output h4:first-child:before,.heading-Im-kMh62Qg.text-output h5:first-child:before,.heading-Im-kMh62Qg.text-output h6:first-child:before,.heading-Im-kMh62Qg.text-output p:first-child:before{color:var(--text-color);content:'\\';\n    font-family: '';font-weight:700;margin-right:5px}","customFonts":[]}}],"settings":{"settings":{"typography":{"fonts":{"headlineFont":{"id":"headlinefont","text":"Headline font","value":{"text":"Inter","value":"var(--inter)"}},"contentFont":{"id":"contentfont","text":"Content font","value":{"text":"Inter","value":"var(--inter)"}}},"colors":{"textColor":{"value":{"label":"var(--black)","value":"#000000"}},"linkColor":{"value":{"label":"var(--blue)","value":"#188bf6"}}}},"background":{"bgImage":{"value":{"url":"","options":"bgCover"}},"backgroundColor":{"value":"var(--white)"}},"percentWidth":[{"text":"0 Percent","value":"progress0"},{"text":"10 Percent","value":"progress10"},{"text":"20 Percent","value":"progress20"},{"text":"30 Percent","value":"progress30"},{"text":"40 Percent","value":"progress40"},{"text":"50 Percent","value":"progress50"},{"text":"60 Percent","value":"progress60"},{"text":"70 Percent","value":"progress70"},{"text":"80 Percent","value":"progress80"},{"text":"90 Percent","value":"progress90"},{"text":"100 Percent","value":"progress100"}],"offsetColor":[{"text":"White","value":"progressbarOffsetWhite"},{"text":"Transparent White","value":"progressbarOffsetTransparentWhite"},{"text":"Black","value":"progressbarOffsetBlack"},{"text":"Transparent Black","value":"progressbarOffsetTransparentBlack"}],"progressBarSize":[{"text":"Small","value":"progressbarSmall"},{"text":"Medium","value":"progressbarMedium"},{"text":"Large","value":"progressbarLarge"}]}},"general":{"general":{"colors":[{"label":"Transparent","value":"transparent"},{"label":"Primary","value":"#37ca37"},{"label":"Secondary","value":"#188bf6"},{"label":"White","value":"#ffffff"},{"label":"Gray","value":"#cbd5e0"},{"label":"Black","value":"#000000"},{"label":"Red","value":"#e93d3d"},{"label":"Orange","value":"#f6ad55"},{"label":"Yellow","value":"#faf089"},{"label":"Green","value":"#9ae6b4"},{"label":"Teal","value":"#81e6d9"},{"label":"Malibu","value":"#63b3ed"},{"label":"Indigo","value":"#757BBD"},{"label":"Purple","value":"#d6bcfa"},{"label":"Pink","value":"#fbb6ce"},{"label":"Cobalt","value":"#155eef"},{"label":"Smoke","value":"#f5f5f5"},{"label":"Overlay","value":"rgba(0, 0, 0, 0.5)"}],"fontsToLoad":["Inter"],"fontsToLoadForPreview":["Inter"],"pageStyles":"","customFonts":[]}},"pageStyles":":root{ --transparent: transparent;\n--primary: #37ca37;\n--secondary: #188bf6;\n--white: #ffffff;\n--gray: #cbd5e0;\n--black: #000000;\n--red: #e93d3d;\n--orange: #f6ad55;\n--yellow: #faf089;\n--green: #9ae6b4;\n--teal: #81e6d9;\n--malibu: #63b3ed;\n--indigo: #757BBD;\n--purple: #d6bcfa;\n--pink: #fbb6ce;\n--cobalt: #155eef;\n--smoke: #f5f5f5;\n--overlay: rgba(0, 0, 0, 0.5);\n--inter: 'Inter';\n--headlinefont: 'Inter';\n--contentfont: 'Inter';\n--text-color: #000000;\n--link-color: #188bf6; } .bg-fixed{bottom:0;top:0;left:0;right:0;position:fixed;overflow:auto;background-color:var(--white)} \n            .drop-zone-draggable .hl_main_popup{box-shadow:none;padding:20px;margin-top:0;border-color:var(--gray);border-width:10px;border-style:solid;border-radius:0;background-color:var(--white)}\n            \n            \n            \n          \n#hl_main_popup.popup-body{position:absolute!important;left:50%!important;bottom:auto!important;transform:translate(-50%,0)!important;right:auto!important;box-shadow:none;padding:20px;margin-top:0;border-color:var(--gray);border-width:10px;border-style:solid;border-radius:0;background-color:var(--white);width:720px}.--mobile #hl_main_popup.popup-body{width:380px!important}@media screen and (min-width:0px) and (max-width:767px){#hl_main_popup.popup-body{width:380px!important}} \n ","trackingCode":{},"fontsForPreview":["'Inter'"],"popups":[{"extra":{"bgImage":{"value":{"mediaType":"image","url":"","opacity":"1","options":"bgCover","svgCode":"","videoUrl":"","videoThumbnail":"","videoLoop":true}},"overlayColor":{"value":"var(--overlay)"},"left":{"value":50,"unit":"%"},"popupDisabled":{"value":false},"popupHide":{"value":false},"minWidth":{"value":"medium-page"},"showPopupOnMouseOut":{"value":"exit","delay":1},"customClass":{"value":[]},"position":{"value":"center"}},"class":{},"styles":{"boxShadow":{"value":"none"},"paddingTop":{"unit":"px","value":20},"paddingBottom":{"unit":"px","value":20},"paddingLeft":{"unit":"px","value":20},"paddingRight":{"value":20,"unit":"px"},"marginTop":{"unit":"px","value":0},"borderColor":{"value":"var(--gray)"},"borderWidth":{"value":"10px"},"borderStyle":{"value":"solid"},"borderRadius":{"value":"0px"},"backgroundColor":{"value":"var(--white)"}},"wrapper":{},"customCss":[],"id":"hl_main_popup","child":[],"meta":"hl_main_popup","title":"Popup","tag":"","updated":true}],"popupsList":[]};
  // builder section for: 1-column row > column > button (captured from Quick Add > Button); ids and texts are filled per page.
  const IMAGE_TPL = {"extra":{"nodeId":"cimage-__B__","visibility":{"value":{"hideDesktop":false,"hideTablet":false,"hideMobile":false}},"imageActions":{"value":"none"},"visitWebsite":{"value":{"url":"","newTab":false}},"downloadFile":{"value":{"fileUrl":"","fileName":""}},"imageProperties":{"value":{"url":"__IMGURL__","altText":"__IMGALT__","compression":true}},"customClass":{"value":[]},"hideElements":{"value":[]},"showElements":{"value":[]},"scrollToElement":{"value":""},"phoneNumber":{"value":""},"emailAddress":{"value":""},"stepPath":{"value":""},"popupId":{"value":""},"elementVersion":{"value":2}},"mobileExtra":{},"class":{"imageEffects":{"value":"img-effects-none"},"entranceAnimation":{"value":null},"animationScale":{"value":1},"animationDuration":{"value":1},"animationDelay":{"value":0},"animationEasing":{"value":"linear"}},"styles":{"paddingLeft":{"unit":"px","value":10},"paddingRight":{"value":10,"unit":"px"},"paddingTop":{"unit":"px","value":10},"paddingBottom":{"unit":"px","value":10},"backgroundColor":{"value":"var(--transparent)"},"opacity":{"value":"1"},"textAlign":{"value":"center"},"boxShadow":{"value":"none"},"width":{"value":"auto","unit":""},"height":{"value":"auto","unit":""},"borderColor":{"value":"var(--black)"},"borderWidth":{"value":"0px"},"borderStyle":{"value":"none"},"borderRadius":{"value":"0px"}},"wrapper":{"marginTop":{"unit":"px","value":0},"marginBottom":{"unit":"px","value":0},"marginLeft":{"unit":"px","value":0},"marginRight":{"unit":"px","value":0},"width":{"value":"auto","unit":""},"height":{"value":"auto","unit":""}},"customCss":[],"tabletStyles":{},"tabletWrapper":{},"mobileStyles":{},"mobileWrapper":{},"id":"image-__B__","type":"element","child":[],"meta":"image","tagName":"c-image","title":"Image","tag":""};
  // form-embed element captured from Quick Add > Form; the form id is the only setting filled per page.
  const FORM_TPL = {"extra":{"nodeId":"cform-__B__","visibility":{"value":{"hideDesktop":false,"hideTablet":false,"hideMobile":false}},"formId":{"value":"__FORMID__"},"action":{"value":"none"},"visitWebsite":{"value":{"url":"","newTab":false}},"customClass":{"value":[]}},"class":{},"styles":{"paddingTop":{"unit":"px","value":0},"paddingBottom":{"unit":"px","value":0},"paddingLeft":{"unit":"px","value":10},"paddingRight":{"value":10,"unit":"px"}},"wrapper":{"marginTop":{"unit":"px","value":0},"marginBottom":{"unit":"px","value":0},"marginLeft":{"unit":"px","value":0},"marginRight":{"unit":"px","value":0},"width":{"value":"auto","unit":""},"height":{"value":"auto","unit":""}},"customCss":[],"id":"form-__B__","type":"element","child":[],"meta":"form","tagName":"c-form","title":"Form","tag":""};
  const BUTTON_TPL ={"id":"section-__S__","metaData":{"id":"section-__S__","type":"section","child":["row-__R__"],"class":{"width":{"value":"fullSection"},"entranceAnimation":{"value":null},"animationScale":{"value":1},"animationDuration":{"value":1},"animationDelay":{"value":0},"animationEasing":{"value":"linear"},"disableAnimationsOnMobile":{"value":true}},"styles":{"boxShadow":{"value":"none"},"paddingLeft":{"unit":"px","value":0},"paddingRight":{"value":0,"unit":"px"},"paddingBottom":{"unit":"px","value":20},"paddingTop":{"unit":"px","value":20},"marginTop":{"unit":"px","value":0},"marginBottom":{"unit":"px","value":0},"marginLeft":{"unit":"px","value":0},"marginRight":{"unit":"px","value":0},"backgroundColor":{"value":"var(--transparent)"},"background":{"value":"none"},"backdropFilter":{"value":"none"},"borderColor":{"value":"var(--black)"},"borderWidth":{"value":"0px"},"borderStyle":{"value":"none"},"borderRadius":{"value":"0px"}},"extra":{"sticky":{"value":"noneSticky"},"visibility":{"value":{"hideDesktop":false,"hideTablet":false,"hideMobile":false}},"bgImage":{"value":{"mediaType":"image","url":"","opacity":"1","options":"bgCover","svgCode":"","videoUrl":"","videoThumbnail":"","videoLoop":true}},"allowRowMaxWidth":{"value":false},"customClass":{"value":[]},"elementScreenshot":{"value":[]}},"wrapper":{},"meta":"section","tagName":"c-section","title":"Section","tabletStyles":{},"tabletWrapper":{},"mobileStyles":{},"mobileWrapper":{},"classStr":"fullSection"},"elements":[{"id":"row-__R__","type":"row","child":["col-__C__"],"class":{"alignRow":{"value":"row-align-center"},"entranceAnimation":{"value":null},"animationScale":{"value":1},"animationDuration":{"value":1},"animationDelay":{"value":0},"animationEasing":{"value":"linear"},"disableAnimationsOnMobile":{"value":true}},"styles":{"boxShadow":{"value":"none"},"paddingLeft":{"value":5,"unit":"px"},"paddingRight":{"value":5,"unit":"px"},"paddingTop":{"value":10,"unit":"px"},"paddingBottom":{"value":10,"unit":"px"},"backgroundColor":{"value":"var(--transparent)"},"background":{"value":"none"},"backdropFilter":{"value":"none"},"borderColor":{"value":"var(--black)"},"borderWidth":{"value":"0px"},"borderStyle":{"value":"none"},"borderRadius":{"value":"0px"}},"extra":{"visibility":{"value":{"hideDesktop":false,"hideTablet":false,"hideMobile":false}},"bgImage":{"value":{"mediaType":"image","url":"","opacity":"1","options":"bgCover","svgCode":"","videoUrl":"","videoThumbnail":"","videoLoop":true}},"rowWidth":{"value":100,"unit":"%"},"customClass":{"value":[]}},"wrapper":{"marginTop":{"unit":"px","value":0},"marginBottom":{"unit":"px","value":0},"marginLeft":{"unit":"","value":"auto"},"marginRight":{"unit":"","value":"auto"}},"tagName":"c-row","meta":"row","tabletStyles":{},"tabletWrapper":{},"mobileStyles":{},"mobileWrapper":{},"title":"1 Column Row","classStr":"row-align-center"},{"id":"col-__C__","type":"col","child":["button-__B__"],"class":{"entranceAnimation":{"value":null},"animationScale":{"value":1},"animationDuration":{"value":1},"animationDelay":{"value":0},"animationEasing":{"value":"linear"},"disableAnimationsOnMobile":{"value":true}},"styles":{"boxShadow":{"value":"none"},"paddingLeft":{"value":5,"unit":"px"},"paddingRight":{"value":5,"unit":"px"},"paddingTop":{"value":10,"unit":"px"},"paddingBottom":{"value":10,"unit":"px"},"backgroundColor":{"value":"var(--transparent)"},"background":{"value":"none"},"backdropFilter":{"value":"none"},"width":{"value":100,"unit":"%"},"borderColor":{"value":"var(--black)"},"borderWidth":{"value":"0px"},"borderStyle":{"value":"none"},"borderRadius":{"value":"0px"}},"extra":{"visibility":{"value":{"hideDesktop":false,"hideTablet":false,"hideMobile":false}},"bgImage":{"value":{"mediaType":"image","url":"","opacity":"1","options":"bgCover","svgCode":"","videoUrl":"","videoThumbnail":"","videoLoop":true}},"columnLayout":{"value":"column"},"justifyContentColumnLayout":{"value":"center"},"alignContentColumnLayout":{"value":"inherit"},"forceColumnLayoutForMobile":{"value":true},"customClass":{"value":[]},"elementVersion":{"value":2}},"wrapper":{"marginLeft":{"unit":"px","value":0},"marginRight":{"unit":"px","value":0},"marginTop":{"unit":"px","value":0},"marginBottom":{"unit":"px","value":0}},"tagName":"c-column","meta":"col","tabletStyles":{},"tabletWrapper":{},"mobileStyles":{},"mobileWrapper":{},"title":"1st Column","noOfColumns":1},{"extra":{"nodeId":"cbutton-__B__","visibility":{"value":{"hideDesktop":false,"hideTablet":false,"hideMobile":false}},"text":{"value":"__BTEXT__"},"subText":{"value":""},"mobileFontSize":{"value":18,"unit":"px"},"desktopFontSize":{"value":16,"unit":"px"},"subTextDesktopFontSize":{"value":15,"unit":"px"},"subTextMobileFontSize":{"value":15,"unit":"px"},"typography":{"value":"var(--headlinefont)"},"iconStart":{"value":{"name":"","unicode":"","fontFamily":""}},"iconEnd":{"value":{"name":"","unicode":"","fontFamily":""}},"action":{"value":"openPopup"},"visitWebsite":{"value":{"url":"","newTab":false}},"downloadFile":{"value":{"fileUrl":"","fileName":""}},"hideElements":{"value":[]},"showElements":{"value":[]},"scrollToElement":{"value":""},"phoneNumber":{"value":""},"emailAddress":{"value":""},"productId":{"value":""},"storeProductId":{"value":""},"storeProductPriceId":{"value":"all"},"storeCollectionId":{"value":""},"stepPath":{"value":""},"saleAction":{"value":"go-to-next-funnel-step"},"popupId":{"value":""},"customClass":{"value":[]}},"class":{"buttonBgStyle":{"value":"custom"},"buttonVp":{"value":"btn-vp"},"buttonHp":{"value":"btn-hp"},"hoverAnimation":{"value":null},"hoverDuration":{"value":0.3},"hoverDelay":{"value":0},"hoverEasing":{"value":"ease-in-out"},"hoverScale":{"value":1.05},"hoverAngle":{"value":5},"hoverDistance":{"value":5},"hoverFillColor":{"value":"#188BF6"},"hoverBorderColor":{"value":"#188BF6"},"hoverBorderThickness":{"value":2},"hoverShadowColor":{"value":"rgba(24, 139, 246, 0.55)"},"hoverBlur":{"value":10},"hoverSpread":{"value":5},"entranceAnimation":{"value":null},"animationScale":{"value":1},"animationDuration":{"value":1},"animationDelay":{"value":0},"animationEasing":{"value":"linear"}},"styles":{"backgroundColor":{"value":"var(--cobalt)"},"color":{"value":"var(--white)"},"secondaryColor":{"value":"var(--white)"},"paddingTop":{"unit":"px","value":16},"paddingBottom":{"unit":"px","value":16},"paddingLeft":{"unit":"px","value":32},"paddingRight":{"value":32,"unit":"px"},"fontWeight":{"value":"","desktop":"500"},"fontWeightSub":{"desktop":"400","value":""},"borderColor":{"value":"var(--white)"},"borderWidth":{"value":"1px"},"borderStyle":{"value":"solid"},"borderRadius":{"value":"5px"},"letterSpacing":{"value":"0","unit":"px"},"textTransform":{"value":"none"},"width":{"value":"auto","unit":"%"},"boxShadow":{"value":"none"},"textShadow":{"value":"none"},"iconColor":{"value":"var(--white)"}},"wrapper":{"marginTop":{"unit":"px","value":0},"marginBottom":{"unit":"px","value":0},"marginLeft":{"unit":"px","value":0},"marginRight":{"unit":"px","value":0},"textAlign":{"value":"center"},"width":{"value":"auto","unit":""},"height":{"value":"auto","unit":""}},"tabletWrapper":{},"mobileWrapper":{},"customCss":[],"id":"button-__B__","tabletStyles":{},"mobileStyles":{},"type":"element","child":[],"meta":"button","tagName":"c-button","title":"Button","tag":""}],"sequence":1,"pageId":"__PAGE__","funnelId":"__FUNNEL__","locationId":"__LOC__","general":{"colors":[{"label":"Transparent","value":"transparent"},{"label":"White","value":"#ffffff"},{"label":"Black","value":"#000000"},{"label":"Cobalt","value":"#155eef"}],"fontsForPreview":["'Inter'"],"rootVars":{"--inter":"'Inter'","--transparent":"transparent","--white":"#ffffff","--black":"#000000","--cobalt":"#155eef"},"sectionStyles":":root{--inter:'Inter';--transparent:transparent;--white:#ffffff;--black:#000000;--cobalt:#155eef}.hl_page-preview--content .col-__C__,.hl_page-preview--content .row-__R__,.hl_page-preview--content .section-__S__{box-shadow:none;padding:20px 0;margin:0;background-color:var(--transparent);backdrop-filter:none;border-color:var(--black);border-width:0;border-style:none;border-radius:0}.hl_page-preview--content .col-__C__,.hl_page-preview--content .row-__R__{margin:0 auto;padding:10px 5px;width:100%}.hl_page-preview--content .col-__C__{margin:0}.hl_page-preview--content .button-__B__{margin:0;text-align:center;width:auto;height:auto}.hl_page-preview--content .cbutton-__B__{font-family:var(--headlinefont);background-color:var(--cobalt);color:var(--white);secondary-color:var(--white);padding:16px 32px;border-color:var(--white);border-width:1px;border-style:solid;border-radius:5px;letter-spacing:0;text-transform:none;width:auto%;box-shadow:none;text-shadow:none;icon-color:var(--white)}#section-__S__>.inner{max-width:1170px}@media (max-width:1024px){#section-__S__{animation:none!important}}.--mobile #row-__R__,.--mobile #section-__S__{animation:none!important}@media (max-width:1024px){#row-__R__{animation:none!important}}#col-__C__>.inner{flex-direction:column;justify-content:center;align-items:inherit;flex-wrap:nowrap}@media (max-width:1024px){#col-__C__{animation:none!important}}.--mobile #col-__C__{animation:none!important}@media screen and (min-width:768px) and (max-width:10000px){.button-__B__ .button-icon-end,.button-__B__ .button-icon-start,.button-__B__ .main-heading-button{font-size:16px;font-weight:500}.button-__B__ .button-icon-start{margin-right:5px}.button-__B__ .button-icon-end{margin-left:5px}.button-__B__ .sub-heading-button{font-size:15px;color:var(--white);font-weight:400}}@media screen and (min-width:768px) and (max-width:1024px){.button-__B__ .button-icon-end,.button-__B__ .button-icon-start,.button-__B__ .main-heading-button{font-size:16px;font-weight:500}.button-__B__ .button-icon-start{margin-right:5px}.button-__B__ .button-icon-end{margin-left:5px}.button-__B__ .sub-heading-button{font-size:15px;color:var(--white);font-weight:400}}@media screen and (min-width:0px) and (max-width:767px){.button-__B__ .button-icon-end,.button-__B__ .button-icon-start,.button-__B__ .main-heading-button{font-size:18px;font-weight:500}.button-__B__ .button-icon-start{margin-right:5px}.button-__B__ .button-icon-end{margin-left:5px}.button-__B__ .sub-heading-button{font-size:15px;color:var(--white);font-weight:undefined}}","customFonts":[]}};


  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /** Pure: a step path is a lowercase slug. */
  function slug(path) {
    const s = String(path || '').trim().toLowerCase().replace(/^\/+/, '').replace(/[^a-z0-9-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
    if (!s) throw new Error('path required (letters, digits, dashes)');
    return s;
  }
  /** Pure: pageData with one heading, fresh element ids, and this page's ids filled in. */
  function buildHeadlinePageData({ funnelId, pageId, locationId, companyId = '', headline, suffix }) {
    if (!headline) throw new Error('headline required');
    const sfx = suffix || Math.random().toString(36).slice(2, 8);
    const s = JSON.stringify(PAGE_TPL).split('__FUNNEL__').join(funnelId).split('__PAGE__').join(pageId).split('__LOC__').join(locationId).split('__COMPANY__').join(companyId)
      .replace(/(section|row|col|heading)-([A-Za-z0-9_-]{10})/g, (m, a, b) => (b.startsWith('align') ? m : `${a}-${b.slice(0, 4)}${sfx}`))
      .replace('<h1>Add a Title Here</h1>', () => `<h1>${esc(headline)}</h1>`);
    return JSON.parse(s);
  }
  /** Pure: a button link must be an http(s) or mailto/tel URL. Returns the trimmed URL. */
  function buttonUrl(url) {
    const u = String(url || '').trim();
    if (!/^(https?:\/\/[^\s]+|mailto:[^\s]+|tel:[^\s]+)$/i.test(u)) throw new Error('button.url must be an http(s), mailto: or tel: link');
    return u;
  }
  /** Pure: a click-to-call / SMS phone number: digits with an optional leading +, spaces, dots, dashes, parentheses. */
  function buttonPhone(v) {
    const t = String(v || '').trim();
    if (!/^\+?[0-9][0-9 ().-]{4,24}$/.test(t)) throw new Error('button.phone must be a phone number such as +15555550100');
    return t;
  }
  /** Pure: a click-to-mail address. */
  function buttonEmail(v) {
    const t = String(v || '').trim();
    if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(t)) throw new Error('button.email must be an email address');
    return t;
  }
  /** Pure: the id of a step in the same funnel (the builder stores the step id in `stepPath`). */
  function buttonStepId(v) {
    const t = String(v || '').trim();
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(t)) throw new Error('button.stepId must be the id of a step in this funnel (see heidiFunnel.addStep)');
    return t;
  }
  /** Builder-native action values, captured live from the Button Actions select. */
  const BUTTON_ACTIONS = { link: 'url', call: 'click-to-call', sms: 'click-to-sms', email: 'click-to-mail', step: 'go-to-funnel-step' };
  /** Pure: headline page plus a second section holding one button. `button.type` is link (default), call, sms, email or step (go to a funnel step by `stepId`). */
  function buildButtonPageData({ funnelId, pageId, locationId, companyId = '', headline, button, suffix }) {
    if (!button || typeof button.text !== 'string' || !button.text.trim()) throw new Error('button.text required');
    const type = button.type || 'link';
    if (!BUTTON_ACTIONS[type]) throw new Error('button.type must be one of link, call, sms, email, step');
    const url = type === 'link' ? buttonUrl(button.url) : '';
    const phone = type === 'call' || type === 'sms' ? buttonPhone(button.phone) : '';
    const email = type === 'email' ? buttonEmail(button.email) : '';
    const stepId = type === 'step' ? buttonStepId(button.stepId) : '';
    const sfx = suffix || Math.random().toString(36).slice(2, 8);
    const data = buildHeadlinePageData({ funnelId, pageId, locationId, companyId, headline, suffix: sfx });
    const tail = (n) => `${n}${sfx}`.slice(0, 10).padEnd(10, 'x');
    const text = button.text.trim();
    const raw = JSON.stringify(BUTTON_TPL).split('__FUNNEL__').join(funnelId).split('__PAGE__').join(pageId).split('__LOC__').join(locationId)
      .split('__S__').join(tail('S')).split('__R__').join(tail('R')).split('__C__').join(tail('C')).split('__B__').join(tail('B'))
      .split('__BTEXT__').join(JSON.stringify(text).slice(1, -1));
    const section = JSON.parse(raw);
    section.sequence = data.sections.length;
    const b = section.elements.find((e) => e.meta === 'button');
    b.extra.action.value = BUTTON_ACTIONS[type];
    if (type === 'link') b.extra.visitWebsite.value = { url, newTab: button.newTab === true };
    if (phone) b.extra.phoneNumber.value = phone;
    if (email) b.extra.emailAddress.value = email;
    if (stepId) b.extra.stepPath.value = stepId;
    data.sections.push(section);
    return data;
  }
  /** Pure: an image must be an https URL (no upload here; the builder's media library is not touched). Returns the trimmed URL. */
  function imageUrl(url) {
    const u = String(url || '').trim();
    if (!/^https:\/\/[^\s"'<>]+$/i.test(u)) throw new Error('image.url must be an https:// link');
    return u;
  }
  /** Pure: headline page plus a second section holding one image element (external https URL, no link action). */
  function buildImagePageData({ funnelId, pageId, locationId, companyId = '', headline, image, suffix }) {
    if (!image || typeof image !== 'object') throw new Error('image.url required');
    const url = imageUrl(image.url);
    const alt = image.alt === undefined ? '' : String(image.alt).trim();
    const sfx = suffix || Math.random().toString(36).slice(2, 8);
    const data = buildHeadlinePageData({ funnelId, pageId, locationId, companyId, headline, suffix: sfx });
    const tail = (n) => `${n}${sfx}`.slice(0, 10).padEnd(10, 'x');
    const tpl = JSON.parse(JSON.stringify(BUTTON_TPL));
    tpl.elements[tpl.elements.findIndex((e) => e.meta === 'button')] = JSON.parse(JSON.stringify(IMAGE_TPL));
    tpl.elements.filter((e) => e.type === 'col').forEach((c) => { c.child = c.child.map((id) => id.replace(/^button-/, 'image-')); });
    // the button's own css rules do not apply to an image element
    tpl.general.sectionStyles = tpl.general.sectionStyles
      .replace(/\.hl_page-preview--content \.button-__B__\{[^}]*\}\.hl_page-preview--content \.cbutton-__B__\{[^}]*\}/, '')
      .replace(/@media screen[^{]*\{(?:\.button-__B__[^{]*\{[^}]*\})+\}/g, '');
    const raw = JSON.stringify(tpl).split('__FUNNEL__').join(funnelId).split('__PAGE__').join(pageId).split('__LOC__').join(locationId)
      .split('__S__').join(tail('S')).split('__R__').join(tail('R')).split('__C__').join(tail('C')).split('__B__').join(tail('B'))
      .split('__IMGURL__').join(JSON.stringify(url).slice(1, -1)).split('__IMGALT__').join(JSON.stringify(alt).slice(1, -1));
    const section = JSON.parse(raw);
    section.sequence = data.sections.length;
    data.sections.push(section);
    return data;
  }
  /** Pure: a form id is the builder's 20-ish character alphanumeric id (the form's `_id`). Returns it trimmed. */
  function formEmbedId(v) {
    const id = String(v || '').trim();
    if (!/^[A-Za-z0-9]{12,40}$/.test(id)) throw new Error('form.formId must be the form id (letters and digits)');
    return id;
  }
  /** Pure: headline page plus a second section holding one form-embed element bound to an existing form. */
  function buildFormPageData({ funnelId, pageId, locationId, companyId = '', headline, form, suffix }) {
    if (!form || typeof form !== 'object') throw new Error('form.formId required');
    const formId = formEmbedId(form.formId);
    const sfx = suffix || Math.random().toString(36).slice(2, 8);
    const data = buildHeadlinePageData({ funnelId, pageId, locationId, companyId, headline, suffix: sfx });
    const tail = (n) => `${n}${sfx}`.slice(0, 10).padEnd(10, 'x');
    const tpl = JSON.parse(JSON.stringify(BUTTON_TPL));
    tpl.elements[tpl.elements.findIndex((e) => e.meta === 'button')] = JSON.parse(JSON.stringify(FORM_TPL));
    tpl.elements.filter((e) => e.type === 'col').forEach((c) => { c.child = c.child.map((id) => id.replace(/^button-/, 'form-')); });
    // the button's own css rules do not apply to a form element
    tpl.general.sectionStyles = tpl.general.sectionStyles
      .replace(/\.hl_page-preview--content \.button-__B__\{[^}]*\}\.hl_page-preview--content \.cbutton-__B__\{[^}]*\}/, '')
      .replace(/@media screen[^{]*\{(?:\.button-__B__[^{]*\{[^}]*\})+\}/g, '');
    const raw = JSON.stringify(tpl).split('__FUNNEL__').join(funnelId).split('__PAGE__').join(pageId).split('__LOC__').join(locationId)
      .split('__S__').join(tail('S')).split('__R__').join(tail('R')).split('__C__').join(tail('C')).split('__B__').join(tail('B'))
      .split('__FORMID__').join(formId);
    const section = JSON.parse(raw);
    section.sequence = data.sections.length;
    data.sections.push(section);
    return data;
  }
  /** Pure: form-embed elements found in saved pageData as { formId }. */
  function formEmbeds(data) {
    const out = [];
    const walk = (n) => {
      if (Array.isArray(n)) n.forEach(walk);
      else if (n && typeof n === 'object') {
        if (n.meta === 'form' && n.extra) out.push({ formId: n.extra.formId && n.extra.formId.value });
        Object.values(n).forEach(walk);
      }
    };
    walk(data);
    return out;
  }
  /** Pure: images found in saved pageData as { url, alt }. */
  function images(data) {
    const out = [];
    const walk = (n) => {
      if (Array.isArray(n)) n.forEach(walk);
      else if (n && typeof n === 'object') {
        if (n.meta === 'image' && n.extra) {
          const v = n.extra.imageProperties && n.extra.imageProperties.value;
          out.push({ url: v && v.url, alt: v && v.altText });
        }
        Object.values(n).forEach(walk);
      }
    };
    walk(data);
    return out;
  }
  /** Pure: buttons found in saved pageData as { text, action, url }. */
  function buttons(data) {
    const out = [];
    const walk = (n) => {
      if (Array.isArray(n)) n.forEach(walk);
      else if (n && typeof n === 'object') {
        if (n.meta === 'button' && n.extra) out.push({ text: n.extra.text && n.extra.text.value, action: n.extra.action && n.extra.action.value,
          url: n.extra.visitWebsite && n.extra.visitWebsite.value && n.extra.visitWebsite.value.url,
          phone: n.extra.phoneNumber && n.extra.phoneNumber.value,
          email: n.extra.emailAddress && n.extra.emailAddress.value,
          stepId: n.extra.stepPath && n.extra.stepPath.value,
          newTab: !!(n.extra.visitWebsite && n.extra.visitWebsite.value && n.extra.visitWebsite.value.newTab) });
        Object.values(n).forEach(walk);
      }
    };
    walk(data);
    return out;
  }
  /** Pure: headings found in saved pageData. */
  const headings = (data) => (data ? JSON.stringify(data).match(/<h[1-6][^>]*>[^<]*<\/h[1-6]>/g) || [] : []);
  /** Compare every submitted root value, including settings and general. The builder may add fields, but may not change or omit submitted values; array order and length must match. */
  function matchesPageData(submitted, saved) {
    function contains(want, got) {
      if (Array.isArray(want)) return Array.isArray(got) && want.length === got.length && want.every((v, i) => contains(v, got[i]));
      if (want && typeof want === 'object') return !!got && typeof got === 'object' && !Array.isArray(got)
        && Object.keys(want).every((k) => Object.hasOwn(got, k) && contains(want[k], got[k]));
      return Object.is(want, got);
    }
    return !!submitted && !!saved && typeof submitted === 'object' && !Array.isArray(submitted)
      && typeof saved === 'object' && !Array.isArray(saved) && contains(submitted, saved);
  }

  const hasMore = (data, count) => [data, data?.pagination].some((page) => page && typeof page === 'object' && !Array.isArray(page)
    && (page.next || page.nextPage || page.hasMore === true
      || (page.total !== undefined && (!Number.isSafeInteger(page.total) || page.total > count))));

  async function list(L) {
    guard(L);
    const r = await api('GET', `/funnels/funnel/list?locationId=${L}&limit=100&offset=0`, undefined, { soft: true });
    const d = r.data;
    const rows = Array.isArray(d) ? d : d && (d.funnels ?? d.data);
    if (!Array.isArray(rows)) throw new Error('Funnel list returned no usable funnels array; inventory is unknown');
    if (rows.some((f) => !f || typeof f !== 'object' || typeof (f._id || f.id) !== 'string' || !(f._id || f.id).trim() || typeof f.name !== 'string' || !f.name.trim()))
      throw new Error('Funnel list contains a malformed row; inventory is unknown');
    const complete = rows.length < 100 && !hasMore(d, rows.length);
    return { status: r.status, funnels: rows.map((f) => ({ id: f._id || f.id, name: f.name, steps: (f.steps || []).length, updatedAt: f.updatedAt })),
      complete, warnings: complete ? [] : ['Funnel list may have more rows.'] };
  }
  async function createFunnel({ locationId: L, name }) {
    guard(L); if (typeof name !== 'string' || !name.trim()) throw new Error('name required');
    const inventory = await list(L);
    if (!inventory.complete) throw new Error('Funnel inventory is incomplete; creation refused');
    const normalized = name.trim().replace(/\s+/g, ' ').toLowerCase();
    if (inventory.funnels.some((f) => f.name.trim().replace(/\s+/g, ' ').toLowerCase() === normalized))
      throw new Error('A funnel with that name already exists; creation refused');
    const r = await api('POST', '/funnels/funnel/create', { locationId: L, name, type: 'funnel' });
    const id = [r.data && r.data.id, r.data && r.data._id].find((value) => typeof value === 'string' && value.trim());
    if (!id) return receipt('funnel.create', { funnelId: null, name, verified: false,
      warnings: ['Create returned no usable id. Check the funnel list before retrying; a funnel may already exist.'] });
    return receipt('funnel.create', { funnelId: id, name, verified: false,
      warnings: ['Created, but no funnel by-id read is available here. Check the funnel by id before trusting it or retrying.'] });
  }
  async function pages(L, funnelId) {
    guard(L);
    const d = (await api('GET', `/funnels/page/list?funnelId=${funnelId}&locationId=${L}`)).data;
    const rows = Array.isArray(d) ? d : d && d.pages;
    if (!Array.isArray(rows)) throw new Error('Funnel page list returned no usable pages array; inventory is unknown');
    if (rows.some((p) => !p || typeof p !== 'object' || typeof (p._id || p.id) !== 'string' || !(p._id || p.id).trim()))
      throw new Error('Funnel page list contains a malformed row; inventory is unknown');
    if (hasMore(d, rows.length)) throw new Error('Funnel page list is incomplete; step creation or verification cannot rely on it');
    return rows.map((p) => ({ id: p._id || p.id, name: p.name, pageVersion: p.pageVersion, hasContent: !!p.pageDataUrl }));
  }
  async function addStep({ locationId: L, funnelId, name, path, type = 'optin_funnel_page' }) {
    guard(L); if (typeof name !== 'string' || !name.trim() || !ID.test(funnelId || '')) throw new Error('funnelId and name required');
    const stepPath = slug(path);
    const before = new Set((await pages(L, funnelId)).map((p) => p.id));
    // A fresh funnel can lag the list read; wait a bounded time for it (read only, never re-create). An incomplete list refuses at once.
    const has = (inv) => inv.funnels.some((f) => f.id === funnelId);
    let inventory = await list(L);
    if (inventory.complete && !has(inventory))
      inventory = (await H.pollUntil(() => list(L), (inv) => !inv.complete || has(inv), { tries: 6, every: 1000 })).value;
    if (!inventory.complete || !has(inventory))
      throw new Error('Funnel inventory is incomplete or does not contain the requested funnel; step creation refused.');
    const stepId = crypto.randomUUID();
    await api('POST', '/funnels/funnel/create-step', { step: { id: stepId, name, url: stepPath, pages: [], type, split: false, control_traffic: 100 }, funnelId });
    let p;
    let verified = false;
    let readFailed = false;
    try {
      const r = await pollUntil(() => pages(L, funnelId), (ps) => ps.some((x) => !before.has(x.id)), { tries: 10, every: 1000 });
      const added = (r.value || []).filter((x) => !before.has(x.id));
      p = added.length === 1 ? added[0] : null;
      const back = p ? await api('GET', `/funnels/page/${p.id}`, undefined, { soft: true }) : null;
      verified = !!(p && back && back.status === 200 && back.data && (back.data._id || back.data.id) === p.id && back.data.funnelId === funnelId
        && back.data.stepId === stepId);
    } catch { readFailed = true; }
    const out = receipt('funnel.addStep', { funnelId, stepId, pageId: p ? p.id : null, path: stepPath, verified: !!verified });
    if (readFailed) out.warnings.push('Post-create page verification failed. Check this step and its page before retrying; the step may have been created.');
    else if (!p) out.warnings.push('Step created but its page is missing or ambiguous in the page list; inspect the step before continuing.');
    else if (!verified) out.warnings.push('The new page could not be verified under the requested funnel; inspect it by id before continuing.');
    return out;
  }
  async function readPage(pageId) {
    guard();
    const p = (await api('GET', `/funnels/page/${pageId}`)).data;
    if (!p || (p._id || p.id) !== pageId) throw new Error('Page read-back id did not match the requested page.');
    let data = null; if (p.pageDataDownloadUrl) { try { data = await (await fetch(p.pageDataDownloadUrl)).json(); } catch { /* storage read can fail */ } }
    return { pageId, name: p.name, funnelId: p.funnelId, locationId: p.locationId, pageVersion: p.pageVersion, hasContent: !!p.pageDataUrl, headings: headings(data), pageData: data };
  }
  async function savePage({ locationId: L, funnelId, pageId, pageData, confirmed }) {
    guard(L);
    if (!pageData || !Array.isArray(pageData.sections)) throw new Error('pageData with sections required');
    for (const [key, expected] of [['pageId', pageId], ['funnelId', funnelId], ['locationId', L]]) {
      if (Object.hasOwn(pageData, key) && pageData[key] !== expected) throw new Error(`pageData ${key} does not match the requested target; save refused.`);
    }
    const p = (await api('GET', `/funnels/page/${pageId}`)).data;
    if (!p || (p._id || p.id) !== pageId) throw new Error('Page read-back id did not match the requested page; save refused.');
    if (p.funnelId !== funnelId) throw new Error('that page does not belong to that funnel');
    if (p.locationId !== L) throw new Error('Page owner sub-account is missing or does not match the requested sub-account; save refused.');
    if (p.pageDataUrl) needConfirm({ confirmed }, 'Replacing a page that already has content');
    const r = await api('POST', `/funnels/builder/autosave/${pageId}`, { funnelId, pageData, pageVersion: p.pageVersion || 1, pageType: 'draft', manualSave: true,
      integrations: { videoBackground: false, blogMeta: { selectedBlogCategories: [], categoryNavigationList: [] }, heading: 1, popup: false } });
    const savedUrl = r.data && r.data.pageDataUrl;
    if (typeof savedUrl !== 'string' || !savedUrl.trim()) return receipt('funnel.savePage', { pageId, funnelId, draft: true,
      warnings: ['Autosave returned no usable data URL. Check this draft by id before retrying; the save may have succeeded.'] });
    // reads lag: poll until the page record points at the data file this save wrote
    let q;
    let back;
    try {
      q = await pollUntil(async () => (await api('GET', `/funnels/page/${pageId}`)).data, (x) =>
        x && (x._id || x.id) === pageId && x.locationId === L && x.pageDataUrl === savedUrl, { tries: 10, every: 1000 });
      back = q.ok ? await readPage(pageId) : null;
    } catch { return receipt('funnel.savePage', { pageId, funnelId, draft: true,
      warnings: ['Post-save page verification failed. Check this draft by id before retrying; the save may have succeeded.'] }); }
    const contentMatches = !!back && back.funnelId === funnelId && back.locationId === L && matchesPageData(pageData, back.pageData);
    const out = receipt('funnel.savePage', { pageId, funnelId, draft: true, verified: q.ok && contentMatches });
    if (!q.ok) out.warnings.push('The page record still points at an older save after 10 s; readPage() again before trusting it.');
    else if (!contentMatches) out.warnings.push('The downloaded draft does not match the submitted page data; inspect readPage() before trusting it.');
    return out;
  }
  async function saveHeadlinePage({ locationId: L, funnelId, pageId, headline, confirmed }) {
    guard(L);
    const pageData = buildHeadlinePageData({ funnelId, pageId, locationId: L, companyId: (await H.me()).companyId || '', headline });
    const out = await savePage({ locationId: L, funnelId, pageId, pageData, confirmed });
    out.op = 'funnel.saveHeadlinePage';
    try {
      const back = await readPage(pageId);
      out.headings = back.headings;
      out.verified = out.verified && back.headings.some((h) => h.includes(esc(headline)));
    } catch {
      out.verified = false;
      out.warnings.push('Headline read-back failed. Check this draft by id before retrying; the save may have succeeded.');
    }
    return out;
  }
  /** Headline plus one link button, as a draft. Same confirm rule as any page replace. */
  async function saveButtonPage({ locationId: L, funnelId, pageId, headline, button, confirmed }) {
    guard(L);
    const pageData = buildButtonPageData({ funnelId, pageId, locationId: L, companyId: (await H.me()).companyId || '', headline, button });
    const out = await savePage({ locationId: L, funnelId, pageId, pageData, confirmed });
    out.op = 'funnel.saveButtonPage';
    try {
      const back = await readPage(pageId);
      out.headings = back.headings;
      out.buttons = buttons(back.pageData);
      const type = button.type || 'link';
      const want = BUTTON_ACTIONS[type];
      const url = type === 'link' ? buttonUrl(button.url) : '';
      const phone = type === 'call' || type === 'sms' ? buttonPhone(button.phone) : '';
      const email = type === 'email' ? buttonEmail(button.email) : '';
      const stepId = type === 'step' ? buttonStepId(button.stepId) : '';
      out.verified = out.verified && back.headings.some((h) => h.includes(esc(headline)))
        && out.buttons.some((b) => b.text === button.text.trim() && b.action === want
          && (type !== 'link' || (b.url === url && b.newTab === (button.newTab === true)))
          && (!phone || b.phone === phone) && (!email || b.email === email) && (!stepId || b.stepId === stepId));
    } catch {
      out.verified = false;
      out.warnings.push('Button read-back failed. Check this draft by id before retrying; the save may have succeeded.');
    }
    return out;
  }
  /** Headline plus one image (external https URL), as a draft. Same confirm rule as any page replace. */
  async function saveImagePage({ locationId: L, funnelId, pageId, headline, image, confirmed }) {
    guard(L);
    const pageData = buildImagePageData({ funnelId, pageId, locationId: L, companyId: (await H.me()).companyId || '', headline, image });
    const out = await savePage({ locationId: L, funnelId, pageId, pageData, confirmed });
    out.op = 'funnel.saveImagePage';
    try {
      const back = await readPage(pageId);
      out.headings = back.headings;
      out.images = images(back.pageData);
      const want = imageUrl(image.url);
      const alt = image.alt === undefined ? '' : String(image.alt).trim();
      out.verified = out.verified && back.headings.some((h) => h.includes(esc(headline)))
        && out.images.some((i) => i.url === want && (i.alt || '') === alt);
    } catch {
      out.verified = false;
      out.warnings.push('Image read-back failed. Check this draft by id before retrying; the save may have succeeded.');
    }
    return out;
  }

  /** Headline plus one form embed bound to an existing form (by id, checked to exist in this sub-account first), as a draft. */
  async function saveFormPage({ locationId: L, funnelId, pageId, headline, form, confirmed }) {
    guard(L);
    const formId = formEmbedId(form && form.formId);
    const f = await api('GET', `${H.SV}/forms/${formId}`, undefined, { soft: true });
    const got = f && f.data && f.data.form;
    if (!got || (got._id || got.id) !== formId || (got.locationId && got.locationId !== L)) throw new Error('That form was not found in this sub-account; nothing saved.');
    const pageData = buildFormPageData({ funnelId, pageId, locationId: L, companyId: (await H.me()).companyId || '', headline, form: { formId } });
    const out = await savePage({ locationId: L, funnelId, pageId, pageData, confirmed });
    out.op = 'funnel.saveFormPage';
    try {
      const back = await readPage(pageId);
      out.headings = back.headings;
      out.forms = formEmbeds(back.pageData);
      out.verified = out.verified && back.headings.some((h) => h.includes(esc(headline))) && out.forms.some((x) => x.formId === formId);
    } catch {
      out.verified = false;
      out.warnings.push('Form read-back failed. Check this draft by id before retrying; the save may have succeeded.');
    }
    return out;
  }

  window.heidiFunnel = Object.assign(H.expose({ list, createFunnel, addStep, pages, readPage, savePage, saveHeadlinePage, saveButtonPage, saveImagePage, saveFormPage }), { pure: { formEmbedId, buildFormPageData, formEmbeds, slug, buildHeadlinePageData, buildButtonPageData, buildImagePageData, imageUrl, images, buttonUrl, buttonPhone, buttonEmail, buttons, headings, matchesPageData } });
  return 'heidiFunnel ready';
})();
/* heidi-asset:end */
