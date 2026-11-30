/* heidi-asset:begin forms */
/*
 * Heidi in-page forms and surveys. Needs heidi-core.js loaded first. Run on the sub-account's tab
 * (top frame, /v2/location/<id>/..., NOT the form or survey builder: an open builder saves over us).
 *
 *   heidiForm.field.email({ required: true })                standard contact fields: firstName, lastName,
 *                                                             fullName, email, phone, companyName
 *   await heidiForm.list(locationId)                          forms and surveys
 *   await heidiForm.create({ locationId, name, fields, submitLabel, onSubmit: { message } | { redirectUrl } })
 *   await heidiForm.update({ locationId, formId, name, fields, submitLabel, onSubmit, confirmed: true })
 *   await heidiForm.get(formId)
 *   await heidiForm.createSurvey({ locationId, name, slides: [{ name, fields }], jumps?: [{ field, equals, toSlide }] })
 *
 * GoHighLevel saves a bare formData with 201 and then shows an empty canvas, so every save sends the
 * builder's full layout object (fieldStyle, formAction, layout, style...) with a complete submit button.
 * Standard contact fields are proven, plus text, dropdown, date and checkbox custom fields via
 * heidiForm.field.custom({ id, fieldKey, name, dataType: 'TEXT', ... }) with the object heidi_custom_fields_upsert returned.
 */
(() => {
  const H = window.__heidi;
  if (!H || H.version !== 1) throw new Error('Load heidi-core.js first (its own javascript_tool call), then this asset.');
  const { api, guard, SV, sleep, receipt, needConfirm } = H;
  const SURVEY_PAGE = 50; // surveys list 422s on limit > 50 (forms accepts 100)
  const SK = {"FORM_SKELETON":{"autoResponder":false,"emailNotifications":false,"form":{"address":{"autoCompleteEnabled":true,"children":[],"label":"Address","placeholder":"Search address","required":true},"autoResponderConfig":null,"conditionalLogic":[],"contactAssociationSettings":null,"desktopImageLayout":"topFixed","emailNotificationsConfig":null,"enableSaveExitConfirmation":true,"enableTimezone":true,"fbPixelId":"","fieldStyle":{"activeTagBgColor":"009EF426","bgColor":"FFFFFFFF","border":{"border":1,"color":"D0D5DDFF","radius":6,"type":"solid"},"fontColor":"101828FF","labelAlignment":"top","labelColor":"344054FF","labelFontFamily":"Inter","labelFontSize":16,"labelFontWeight":500,"labelWidth":200,"mapPrimaryColorToButtonColor":false,"mobileLabelColor":"344054FF","mobilePlaceholderColor":"667085FF","padding":{"bottom":8,"left":8,"right":8,"top":8},"placeholderColor":"667085FF","placeholderFontFamily":"Inter","placeholderFontSize":16,"placeholderFontWeight":400,"primaryColor":"155EEFFF","shadow":{"blur":2,"color":"1018280D","horizontal":0,"spread":0,"vertical":1},"shortLabel":{"color":"464D5FFF","fontFamily":"Inter","fontSize":12,"fontWeight":300,"mobileColor":"464D5FFF"},"width":900},"formAction":{"actionType":"2","headerImageSrc":"","mobileHeaderImageSrc":"","mobileHeaderImageSrcDeleted":false,"redirectUrl":"","thankyouText":"<p style='font-family: Inter, sans-serif; font-size: 18px; font-weight: 600; line-height: 28px; text-align: center; margin: 0;'>😊</p><p style='font-family: Inter, sans-serif; font-size: 16px; font-weight: 600; line-height: 24px; text-align: center; margin: 4px 0 0; color: #101828;'>We appreciate your feedback!</p><p style='font-family: Inter, sans-serif; font-size: 12px; font-weight: 400; line-height: 18px; text-align: center; margin: 4px 0 0; color: #101828;'>Thank you for taking the time to complete this form.</p>"},"formLabelVisible":true,"formSchedule":{"appearance":{"agencyBranding":false,"cardBackground":"#ffffff","cardHeight":0,"cardWidth":460,"cornerRadius":14,"margin":{"bottom":"auto","left":"auto","right":"auto","top":"auto"},"padding":{"bottom":48,"left":40,"right":40,"top":48},"pageBackground":"#f9fafb","shadow":"soft"},"close":{"date":"","mode":"never","time":""},"enabled":false,"open":{"date":"","mode":"anytime","time":""},"states":{"after":{"html":"","mode":"page","redirectUrl":""},"before":{"html":"","mode":"page","redirectUrl":""}},"timezone":""},"formSubmissionEvent":"SubmitApplication","fullScreenMode":true,"generateSubmissionDocument":false,"height":711,"imageCornerRadius":0,"imageFieldSpacing":24,"imageFocusPoint":{"x":50,"y":50},"inputStyleType":"box","isGDPRCompliant":false,"layout":1,"mobileImageLayout":"header","mobileLayout":1,"opportunitySettings":null,"pageViewEvent":"PageView","payment":null,"showImage":false,"showRecommendationsBeforeSaving":true,"showSubmissionInConversationsFeed":false,"stickyContact":false,"style":{"acBranding":false,"background":"FFFFFFFF","bgImage":"","border":{"border":1,"color":"FFFFFFFF","radius":8,"style":"solid"},"fieldSpacing":16,"mobileBgImage":"","mobileBgImageDeleted":false,"padding":{"bottom":16,"extraPaddingComputingProcessed":true,"left":16,"right":16,"top":16},"shadow":{"blur":4,"color":"57647e36","horizontal":0,"spread":0,"vertical":4}},"submitMessageStyle":{"bgColor":"FFFFFF","cornerRadius":10,"fontWeight":400,"isEnabled":true,"margin":{"bottom":"auto","left":"auto","right":"auto","top":"auto"},"mobileBgColor":"FFFFFF","mobileFontWeight":400,"mobileMargin":{"bottom":"auto","left":"auto","right":"auto","top":"auto"},"mobilePadding":{"bottom":48,"left":48,"right":48,"top":48},"padding":{"bottom":48,"left":48,"right":48,"top":48}},"surveyImageSettings":{"slideSettings":{},"surveyDefault":{"desktopImageLayout":"topFixed","headerImageSrc":"","imageCornerRadius":0,"imageFieldSpacing":24,"imageFocusPoint":{"x":50,"y":50},"mobileHeaderImageSrc":"","mobileHeaderImageSrcDeleted":false,"mobileImageLayout":"header","showImage":false}},"width":800},"language":"en-US","recurringProductCurrency":"USD","recurringProductId":null,"recurringProducts":[]},"SURVEY_SKELETON":{"autoResponder":false,"emailNotifications":false,"enablePartialContactCreation":false,"form":{"address":{"autoCompleteEnabled":true,"children":[],"label":"Address","placeholder":"Search address","required":true},"autoResponderConfig":null,"conditionalLogic":[],"contactAssociationSettings":null,"customStyle":"","desktopImageLayout":"topFixed","disableAutoNavigation":true,"emailNotificationsConfig":null,"enableSaveExitConfirmation":true,"enableTimezone":true,"fbPixelId":"","fieldStyle":{"activeTagBgColor":"009ef426","bgColor":"FFFFFFFF","border":{"border":1,"color":"D0D5DDFF","radius":6,"type":"solid"},"fontColor":"000000","labelAlignment":"top","labelColor":"344054FF","labelFontFamily":"Inter","labelFontSize":16,"labelFontWeight":500,"labelWidth":200,"mobileLabelColor":"344054FF","mobilePlaceholderColor":"667085FF","padding":{"bottom":8,"left":8,"right":8,"top":8},"placeholderColor":"667085FF","placeholderFontFamily":"Inter","placeholderFontSize":16,"placeholderFontWeight":400,"primaryColor":"155EEFFF","shadow":{"blur":2,"color":"1018280D","horizontal":0,"spread":0,"vertical":1},"shortLabel":{"color":"464D5FFF","fontFamily":"Roboto","fontSize":12,"fontWeight":300,"mobileColor":"344054FF","mobileFontFamily":"Roboto"}},"footerStyle":{"backgroundFill":"FFFFFFFF","buttonStyle":{"backButtonBgColor":"FFFFFFFF","buttonType":"textAndArrow","fontColor":"004EEBFF","nextBtnText":"Next","nextButtonBgColor":"FFFFFFFF","position":"leftAndRight","prevBtnText":"Go Back","submitBtnText":"Submit","submitButtonBgColor":"FFFFFFFF"},"computedStyles":{"showArrow":true,"showText":true,"styles":{"arrowColor":"#004EEBFF","backButton":{"backgroundColor":"#FFFFFFFF","borderRadius":"0 0 0 12px","height":"56px","opacity":0.8},"container":{"color":"#004EEBFF","height":"56px","justifyContent":"space-between","position":"static"},"footer":{"backgroundColor":"#FFFFFFFF","borderRadius":"0 0 12px 12px","boxShadow":"0px 12px 16px 4px #10182814","fontFamily":"Inter","fontSize":"16px","fontWeight":"600","height":"56px","position":"static","webkitBoxShadow":"0px 12px 16px 4px #10182814"},"icon":{"color":"#004EEBFF","height":"19.2px","verticalAlign":"text-bottom","width":"19.2px"},"loader":{"position":"relative","right":"30px","transform":"translate(-50%, 20%)"},"nextButton":{"backgroundColor":"#FFFFFFFF","borderRadius":"0 0 12px 0","height":"56px"},"progressBar":{"barStyle":{"backgroundColor":"#FFFFFF00","border":"1px solid #84ADFF","borderRadius":"12px"},"fillStyle":{"backgroundColor":"#84ADFF","borderRadius":"8px 0 0 8px","color":"#B2CCFF"},"textStyle":{"color":"#B2CCFF"}},"submitButton":{"backgroundColor":"#FFFFFFFF","borderRadius":"0 0 12px 0","height":"56px"},"surveyWrapper":{"borderRadius":"12px","boxShadow":"0px 12px 16px 4px #10182814","marginBottom":"56px"}}},"enableProgressBar":false,"fontFamily":"Inter","fontSize":16,"fontWeight":"600","height":56,"progressBarStyle":{"borderColor":"84ADFF","borderRadius":12,"borderWidth":1,"completeFillColor":"84ADFF","inactiveFillColor":"FFFFFF00","textColor":"B2CCFF"},"stickyFooter":true,"theme":"steps"},"formAction":{"actionType":"2","disqualifiedText":"Thank you for taking the time to complete this survey.","disqualifiedType":"2","disqualifiedUrl":"","endsurveyText":"Thank you for taking the time to complete this survey.","endsurveyType":"2","endsurveyUrl":"","fieldPerPage":1,"fieldSettingEnable":false,"footerHtml":"","headerFullWidthEnable":false,"headerImageSrc":"","mobileHeaderImageSrc":"","mobileHeaderImageSrcDeleted":false,"redirectUrl":"","thankyouText":"<p style='font-family: Inter, sans-serif; font-size: 18px; font-weight: 600; line-height: 28px; text-align: center; margin: 0;'>😊</p><p style='font-family: Inter, sans-serif; font-size: 16px; font-weight: 600; line-height: 24px; text-align: center; margin: 4px 0 0; color: #101828;'>We appreciate your feedback!</p><p style='font-family: Inter, sans-serif; font-size: 12px; font-weight: 400; line-height: 18px; text-align: center; margin: 4px 0 0; color: #101828;'>Thank you for taking the time to complete this survey.</p>"},"formLabelVisible":true,"formSchedule":{"appearance":{"agencyBranding":false,"cardBackground":"#ffffff","cardHeight":0,"cardWidth":460,"cornerRadius":14,"margin":{"bottom":"auto","left":"auto","right":"auto","top":"auto"},"padding":{"bottom":48,"left":40,"right":40,"top":48},"pageBackground":"#f9fafb","shadow":"soft"},"close":{"date":"","mode":"never","time":""},"enabled":false,"open":{"date":"","mode":"anytime","time":""},"states":{"after":{"html":"","mode":"page","redirectUrl":""},"before":{"html":"","mode":"page","redirectUrl":""}},"timezone":""},"formSubmissionEvent":"SubmitApplication","generateSubmissionDocument":false,"imageCornerRadius":0,"imageFieldSpacing":24,"imageFocusPoint":{"x":50,"y":50},"inputStyleType":"box","isAnimationDisabled":false,"isBackButtonEnable":false,"isGDPRCompliant":false,"isProgressBarEnabled":true,"isSurveyScrollEnabled":false,"mobileFooterStyle":{"backgroundFill":"FFFFFF","buttonStyle":{"arrowFillColor":"FFFFFF","buttonType":"onlyArrow","fontColor":"155EEFFF","position":"leftAndRight","submitBtnText":"SUBMIT","submitButtonBgColor":"FFFFFF"},"computedStyles":{"showArrow":true,"showText":false,"styles":{"arrowColor":"#155EEFFF","backButton":{"backgroundColor":"transparent","borderRadius":"0 0 0 12px","height":"50px","opacity":0.8},"container":{"color":"#155EEFFF","height":"50px","justifyContent":"space-between","position":"static"},"footer":{"backgroundColor":"#FFFFFF","borderRadius":"0 0 12px 12px","boxShadow":"0px 12px 16px 4px #10182814","fontFamily":"Inter","fontSize":"14px","fontWeight":400,"height":"50px","position":"static","webkitBoxShadow":"0px 12px 16px 4px #10182814"},"icon":{"color":"#155EEFFF","height":"20px","verticalAlign":"text-bottom","width":"20px"},"loader":{"position":"relative","right":"30px","transform":"translate(-50%, 20%)"},"nextButton":{"backgroundColor":"transparent","borderRadius":"0 0 12px 0","height":"50px"},"progressBar":{"barStyle":{"backgroundColor":"#FFFFFF00","border":"none","borderRadius":"8px"},"fillStyle":{"backgroundColor":"#84ADFF","borderRadius":"8px 0 0 8px","color":"#155EEFFF"},"textStyle":{"color":"#155EEFFF"}},"submitButton":{"backgroundColor":"#FFFFFF","borderRadius":"0 0 12px 0","height":"50px"},"surveyWrapper":{"borderRadius":"12px","boxShadow":"0px 12px 16px 4px #10182814","marginBottom":"50px"}}},"enableProgressBar":true,"fontFamily":"Inter","fontSize":14,"fontWeight":400,"height":50,"progressBarStyle":{"completeFillColor":"84ADFF","inactiveFillColor":"FFFFFF00","textColor":"155EEFFF"},"stickyFooter":true},"mobileImageLayout":"header","opportunitySettings":null,"pageViewEvent":"PageView","payment":null,"showImage":false,"showRecommendationsBeforeSaving":true,"showSubmissionInConversationsFeed":false,"stickyContact":false,"style":{"acBranding":false,"background":"FFFFFF","bgImage":"","border":{"border":1,"color":"EAECF0FF","radius":12,"style":"solid"},"fieldSpacing":16,"mobileBgImage":"","mobileBgImageDeleted":false,"padding":{"bottom":16,"extraPaddingComputingProcessed":true,"left":16,"right":16,"top":16},"shadow":{"blur":16,"color":"10182814","horizontal":0,"spread":4,"vertical":12}},"submitMessageStyle":{"bgColor":"FFFFFF","cornerRadius":10,"fontWeight":500,"isEnabled":true,"margin":{"bottom":"auto","left":"auto","right":"auto","top":"auto"},"mobileBgColor":"FFFFFF","mobileFontWeight":500,"mobileMargin":{"bottom":"auto","left":"auto","right":"auto","top":"auto"},"mobilePadding":{"bottom":48,"left":48,"right":48,"top":48},"padding":{"bottom":48,"left":48,"right":48,"top":48}},"surveyImageSettings":{"slideSettings":{},"surveyDefault":{"desktopImageLayout":"topFixed","headerImageSrc":"","imageCornerRadius":0,"imageFieldSpacing":24,"imageFocusPoint":{"x":50,"y":50},"mobileHeaderImageSrc":"","mobileHeaderImageSrcDeleted":false,"mobileImageLayout":"header","showImage":false}},"width":800},"language":"en-US","newFooter":true,"recurringProductCurrency":"USD","recurringProductId":null,"recurringProducts":[],"slides":[{"active":false,"button":{"background":"18BD5BFF","border":{"border":0,"padding":{"bottom":0,"left":0,"right":0,"top":0},"radius":0},"color":"FFFFFF"},"id":"1792638050039-0","slideData":[],"slideName":"Slide 1"}],"surveyLogicLinkById":true},"SUBMIT_BUTTON":{"active":false,"align":"center","background":"","bgColor":"155EEFFF","border":0,"borderColor":"140C0CFF","borderRadius":6,"borderType":"solid","color":"FFFFFFFF","fieldWidthPercentage":100,"fontFamily":"Inter","fontSize":15,"fullwidth":true,"hiddenFieldQueryKey":"button","label":"Submit","padding":{"bottom":8,"left":14,"right":14,"top":8},"placeholder":"Button","radius":8,"shadow":{"blur":2,"color":"1018280D","horizontal":0,"spread":0,"vertical":1},"standard":true,"subTextColor":"000000","subTextFontFamily":"Inter","subTextFontSize":14,"subTextWeight":200,"submitSubText":"","tag":"button","type":"submit","weight":500}};
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const std = (tag, label, type, typeLabel, placeholder, extra) => (o = {}) => Object.assign({ fieldWidthPercentage: 100, hiddenFieldQueryKey: tag, label, placeholder, required: false, standard: true, tag, type, typeLabel }, extra || {}, o);
  const field = {
    firstName: std('first_name', 'First Name', 'text', 'Text', 'First name'),
    lastName: std('last_name', 'Last Name', 'text', 'Text', 'Last name'),
    fullName: std('full_name', 'Full Name', 'text', 'Text', 'Full name'),
    email: std('email', 'Email', 'email', 'Email', 'you@company.com', { required: true }),
    phone: std('phone', 'Phone', 'text', 'Phone', '+1 (555) 000-0000', { enableCountryPicker: false }),
    companyName: std('organization', 'Company', 'text', 'Text', 'Company name'),
  };

  const CUSTOM_TYPES = ['TEXT', 'SINGLE_OPTIONS', 'MULTIPLE_OPTIONS', 'DATE', 'CHECKBOX', 'PHONE', 'MONETORY', 'RADIO'];
  /** Pure: a TEXT, dropdown (SINGLE_OPTIONS), DATE or CHECKBOX contact custom field, shaped like the form builder saves it (tag is the custom field id). */
  function customText(cf, o = {}) {
    if (!cf || !cf.id || !cf.fieldKey || !cf.name) throw new Error('custom field needs id, fieldKey and name (from heidi_custom_fields_upsert)');
    const dt = cf.dataType || 'TEXT';
    if (!CUSTOM_TYPES.includes(dt)) throw new Error('only ' + CUSTOM_TYPES.join(', ') + ' custom fields are proven in forms, not ' + dt);
    const opts = cf.picklistOptions || cf.options;
    if ((dt === 'SINGLE_OPTIONS' || dt === 'MULTIPLE_OPTIONS' || dt === 'CHECKBOX' || dt === 'RADIO') && !(Array.isArray(opts) && opts.length)) throw new Error(dt + ' custom field needs its options (picklistOptions)');
    // per-type extras, as the builder saved them
    const extra = dt === 'SINGLE_OPTIONS' || dt === 'MULTIPLE_OPTIONS' ? { picklistOptions: opts } : dt === 'PHONE' ? { enableCountryPicker: false } : dt === 'CHECKBOX' || dt === 'RADIO' ? { picklistOptions: opts, optionDisplayType: 'TEXT_ONLY' } : dt === 'DATE' ? { defaultTime: 'none', format: 'YYYY-MM-DD', separator: '-', timeFormat: '24' } : {};
    return Object.assign({ active: false, allowCustomOption: false, dataType: dt, documentType: 'field', edit: false, fieldKey: cf.fieldKey, fieldWidthPercentage: 100, hiddenFieldQueryKey: String(cf.fieldKey).replace(/^contact\./, ''), id: cf.id, label: cf.name, locationId: cf.locationId, model: cf.model || 'contact', name: cf.name, optionDisplayType: null, parentId: cf.parentId, placeholder: '', position: cf.position, required: false, standard: false, tag: cf.id, type: dt.toLowerCase() }, extra, o);
  }
  field.custom = customText;

  /** Pure: every field complete, and something that identifies a contact. */
  function lintFields(fields, { needContact = true } = {}) {
    if (!Array.isArray(fields) || !fields.length) throw new Error('fields required');
    for (const f of fields) {
      if (!f || !f.tag || !f.type || !f.label) throw new Error('field missing tag/type/label: ' + JSON.stringify(f).slice(0, 120));
      if (f.type === 'submit') throw new Error('do not pass a submit field; use submitLabel');
    }
    const tags = fields.map((f) => f.tag);
    const dup = tags.find((t, i) => tags.indexOf(t) !== i);
    if (dup) throw new Error('duplicate field ' + dup);
    if (needContact && !fields.some((f) => f.tag === 'email' || f.tag === 'phone')) throw new Error('a form without email or phone cannot create or update a contact');
  }

  function checkCustomFields(fields, locationId) {
    for (const f of fields) {
      if (f.standard === false && (f.locationId !== locationId || f.model !== 'contact'))
        throw new Error('Custom field must belong to this sub-account and the contact model; save refused.');
    }
  }

  /** Pure: formAction. actionType '1' = open a URL, '2' = show a message. */
  function onSubmitAction(base, onSubmit) {
    const a = Object.assign({}, base);
    if (onSubmit && Object.prototype.hasOwnProperty.call(onSubmit, 'redirectUrl')) {
      let url;
      try { url = new URL(onSubmit.redirectUrl); } catch { throw new Error('redirectUrl must be a valid HTTPS URL with a host (https://)'); }
      if (url.protocol !== 'https:' || !url.hostname || url.username || url.password || /\s/.test(onSubmit.redirectUrl))
        throw new Error('redirectUrl must be a valid HTTPS URL with a host (https://)');
      a.actionType = '1'; a.redirectUrl = onSubmit.redirectUrl;
    } else if (onSubmit && onSubmit.message) { a.actionType = '2'; a.thankyouText = onSubmit.message; a.redirectUrl = ''; }
    return a;
  }

  /** Pure: the full formData (layout object) for a form save. current = existing formData or null. */
  function buildFormData({ current = null, fields, submitLabel, onSubmit, themeId }) {
    let fd;
    if (!current) { fd = clone(SK.FORM_SKELETON); if (themeId) fd.form.currentThemeId = themeId; }
    else {
      fd = clone(current); delete fd.lastUpdatedAt;
      // records saved without the layout object render blank: rebuild the skeleton around what is there
      if (!fd.form || !fd.form.fieldStyle) fd = Object.assign(clone(SK.FORM_SKELETON), fd, { form: Object.assign(clone(SK.FORM_SKELETON.form), fd.form || {}) });
    }
    if (fields) {
      lintFields(fields);
      fd.form.fields = [...fields.map(clone), Object.assign(clone(SK.SUBMIT_BUTTON), { label: submitLabel || 'Submit' })];
    } else if (submitLabel) {
      const b = (fd.form.fields || []).find((f) => f.type === 'submit'); if (b) b.label = submitLabel;
    }
    if (!fd.form.fields || !fd.form.fields.some((f) => f.type === 'submit')) throw new Error('a form needs fields and a submit button');
    if (onSubmit) fd.form.formAction = onSubmitAction(fd.form.formAction || SK.FORM_SKELETON.form.formAction, onSubmit);
    return fd;
  }

  /** Pure: the full formData for a survey. */
  function buildSurveyData({ slides, jumps, themeId, now = Date.now() }) {
    if (!Array.isArray(slides) || !slides.length) throw new Error('slides required');
    const all = slides.flatMap((s) => s.fields || []);
    lintFields(all);
    const fd = clone(SK.SURVEY_SKELETON); if (themeId) fd.form.currentThemeId = themeId;
    const proto = fd.slides[0];
    fd.slides = slides.map((s, i) => {
      if (!(s.fields || []).length) throw new Error(`slide ${i + 1} has no fields`);
      return Object.assign(clone(proto), { id: `${now}-${i}`, slideName: s.name || `Slide ${i + 1}`, slideData: s.fields.map(clone) });
    });
    if (jumps !== undefined) fd.form.conditionalLogic = buildJumps(fd.slides, jumps);
    return fd;
  }

  /** Pure: survey jump rules as the builder saves them. jumps = [{ field: <radio tag or field key>, equals: <one of its options>, toSlide: <slide name or 1-based number> }]. */
  function buildJumps(slides, jumps) {
    if (!Array.isArray(jumps)) throw new Error('jumps must be a list');
    return jumps.map((j, n) => {
      const where = `jump ${n + 1}`;
      if (!j || typeof j !== 'object') throw new Error(where + ' must be an object');
      const want = String(j.field || '');
      const f = slides.flatMap((s) => s.slideData).find((x) => x.type === 'radio' && (x.tag === want || x.fieldKey === want || x.hiddenFieldQueryKey === want));
      if (!f) throw new Error(where + ': field must be a RADIO custom field placed on a slide (heidiForm.field.custom with dataType RADIO)');
      if (!(f.picklistOptions || []).includes(j.equals)) throw new Error(where + ': equals must be one of the radio options: ' + (f.picklistOptions || []).join(', '));
      const idx = typeof j.toSlide === 'number' ? j.toSlide - 1 : slides.findIndex((s) => s.slideName === j.toSlide);
      const target = slides[idx];
      if (!Number.isInteger(idx) || !target) throw new Error(where + ': toSlide must be an existing slide name or 1-based number');
      if (slides.findIndex((s) => s.slideData.includes(f)) === idx) throw new Error(where + ': a jump cannot target the slide holding its own field');
      return { conditionalOperation: 'then', conditions: [{ selectedField: f.hiddenFieldQueryKey, selectedOperation: 'isEqualTo', inputValue: j.equals }], outcome: { type: 'jumpTo', jumpTarget: target.id, jumpTargetType: 'slide', value: '' } };
    });
  }

  function summarize(id, o) {
    const f = (o.formData && o.formData.form) || {};
    return { formId: id, name: o.name, fields: (f.fields || []).map((x) => ({ tag: x.tag || x.hiddenFieldQueryKey, type: x.type, label: x.label, required: !!x.required })), onSubmit: f.formAction && { actionType: f.formAction.actionType, redirectUrl: f.formAction.redirectUrl || '' } };
  }
  // Compare builder content in order. The server may add ids, timestamps and styling,
  // so only submitted content keys participate; a missing submitted key is a mismatch.
  const FIELD_CONTENT = ['tag', 'type', 'label', 'placeholder', 'required', 'picklistOptions', 'options', 'optionDisplayType', 'fieldKey', 'hiddenFieldQueryKey'];
  const ACTION_CONTENT = ['actionType', 'redirectUrl', 'thankyouText'];
  function contentMatches(want, got, keys) {
    if (!want || !got) return false;
    return keys.every((k) => !Object.prototype.hasOwnProperty.call(want, k) ||
      (Object.prototype.hasOwnProperty.call(got, k) && JSON.stringify(want[k]) === JSON.stringify(got[k])));
  }
  function fieldsMatch(want, got) {
    return Array.isArray(want) && Array.isArray(got) && want.length === got.length &&
      want.every((f, i) => contentMatches(f, got[i], FIELD_CONTENT));
  }
  /** Pure: does the by-id read-back retain the submitted form content? */
  function matchesSaved(fd, readBack) {
    const got = ((readBack || {}).formData || {}).form;
    return !!got && fieldsMatch(fd.form.fields, got.fields) &&
      (!fd.form.formAction || contentMatches(fd.form.formAction, got.formAction, ACTION_CONTENT));
  }
  // The server returns object keys sorted, so compare structure, not key order.
  function sortKeys(v) {
    if (Array.isArray(v)) return v.map(sortKeys);
    if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
    return v;
  }
  /** Pure: survey slide order, names and field content must survive the by-id read. */
  function matchesSurvey(fd, readBack) {
    const want = fd.slides;
    const got = ((readBack || {}).formData || {}).slides;
    const wantLogic = (fd.form || {}).conditionalLogic;
    const gotLogic = (((readBack || {}).formData || {}).form || {}).conditionalLogic;
    return Array.isArray(want) && Array.isArray(got) && want.length === got.length &&
      want.every((s, i) => s.slideName === got[i]?.slideName && fieldsMatch(s.slideData, got[i].slideData)) &&
      (!Array.isArray(wantLogic) || !wantLogic.length || JSON.stringify(sortKeys(wantLogic)) === JSON.stringify(sortKeys(gotLogic)));
  }

  async function themeId(L) { try { const t = (await api('GET', `${SV}/forms/themes?locationId=${L}`)).data.themes || []; return (t.find((x) => x.default) || t[0] || {})._id; } catch { return undefined; } }

  // A fresh id can 404 for a few seconds. Establish it by id before the one save attempt.
  async function waitForId(kind, id) {
    for (let i = 0; i < 8; i++) {
      try {
        const g = (await api('GET', `${SV}/${kind}/${id}`)).data;
        const o = g && (g.form || g.survey);
        if (o && (o._id || o.id) === id) return true;
      } catch { /* The new id may not be readable yet. */ }
      if (i < 7) await sleep(1000);
    }
    return false;
  }
  async function save(kind, id, body) {
    const w = await api('POST', `${SV}/${kind}/${id}`, body);
    const stamp = w.data && w.data.data && w.data.data.dateUpdated;
    const matches = kind === 'surveys' ? matchesSurvey : matchesSaved;
    for (let i = 0; i < 12; i++) {
      const g = (await api('GET', `${SV}/${kind}/${id}`)).data; const o = g.form || g.survey;
      if (o && (o._id || o.id) === id && o.name === body.name && matches(body.formData, o) &&
          (!stamp || o.dateUpdated >= stamp)) return o;
      if (i < 11) await sleep(1000);
    }
    return null;
  }

  async function list(L) {
    guard(L);
    const forms = (await api('GET', `${SV}/forms/?locationId=${L}&type=form&productType=form&skip=0&limit=100`, undefined, { soft: true })).data;
    const surveys = (await api('GET', `${SV}/surveys/?locationId=${L}&skip=0&limit=${SURVEY_PAGE}`, undefined, { soft: true })).data;
    const pick = (x, key) => {
      const rows = Array.isArray(x) ? x : x && (x[key] ?? x.data);
      if (!Array.isArray(rows)) throw new Error(`${key} list returned no usable ${key} array; inventory is unknown`);
      if (rows.some((f) => !f || typeof f !== 'object' || typeof (f._id || f.id) !== 'string' || !(f._id || f.id).trim() || typeof f.name !== 'string' || !f.name.trim()))
        throw new Error(`${key} list contains a malformed row; inventory is unknown`);
      return rows.map((f) => ({ id: f._id || f.id, name: f.name, updatedAt: f.dateUpdated || f.updatedAt }));
    };
    const formRows = pick(forms, 'forms');
    const surveyRows = pick(surveys, 'surveys');
    const hasMore = (data, count) => [data, data?.pagination].some((page) => page && typeof page === 'object' && !Array.isArray(page)
      && (page.next || page.nextPage || page.hasMore === true
        || (page.total !== undefined && (!Number.isSafeInteger(page.total) || page.total > count))));
    const complete = { forms: formRows.length < 100 && !hasMore(forms, formRows.length),
      surveys: surveyRows.length < SURVEY_PAGE && !hasMore(surveys, surveyRows.length) };
    return { forms: formRows, surveys: surveyRows,
      complete,
      warnings: [!complete.forms && 'Form list may have more rows.',
        !complete.surveys && 'Survey list may have more rows.'].filter(Boolean) };
  }
  async function create({ locationId: L, name, fields, submitLabel = 'Submit', onSubmit }) {
    guard(L); if (typeof name !== 'string' || !name.trim()) throw new Error('name required');
    const inventory = await list(L);
    if (!inventory.complete.forms) throw new Error('Form list is incomplete; create refused. Check the full inventory before retrying.');
    if (inventory.forms.some((f) => f.name.trim().replace(/\s+/g, ' ').toLowerCase() === name.trim().replace(/\s+/g, ' ').toLowerCase()))
      throw new Error('A form with this name already exists; create refused.');
    const fd = buildFormData({ fields, submitLabel, onSubmit, themeId: await themeId(L) });
    checkCustomFields(fd.form.fields, L);
    const c = await api('POST', `${SV}/forms/`, { locationId: L, productType: 'form', source: 'landing_page' });
    const id = c.data && c.data.form && (c.data.form._id || c.data.form.id);
    if (typeof id !== 'string' || !id.trim()) return receipt('form.create', { name,
      warnings: ['Create returned no usable id. Check the form list before retrying; the form may already exist.'] });
    if (!(await waitForId('forms', id))) return receipt('form.create', { formId: id, name,
      warnings: ['New form id is not readable yet; save was not attempted. Check this form by id before continuing.'] });
    let o;
    try { o = await save('forms', id, { name, formData: fd }); }
    catch { return receipt('form.create', { formId: id, name,
      warnings: ['Save or post-create verification failed. Check this form by id before retrying; the create may have succeeded.'] }); }
    const out = receipt('form.create', Object.assign(o ? summarize(id, o) : {}, { formId: id, verified: !!o && (o._id || o.id) === id && matchesSaved(fd, o) && o.name === name }));
    if (!o) out.warnings.push('Saved, but the read-back is still stale. Run get(formId) before trusting it.');
    out.builderHint = 'Open Sites > Forms to see it. Close the builder before Heidi edits it again.';
    return out;
  }
  async function update({ locationId: L, formId, name, fields, submitLabel, onSubmit, confirmed }) {
    guard(L); needConfirm({ confirmed }, 'Changing an existing form');
    if (name !== undefined && (typeof name !== 'string' || !name.trim())) throw new Error('name must be a non-empty string');
    const cur = (await api('GET', `${SV}/forms/${formId}`)).data.form;
    if (!cur || (cur._id || cur.id) !== formId) throw new Error('Form read-back id did not match the requested form; update refused.');
    if (typeof cur.locationId !== 'string' || cur.locationId !== L)
      throw new Error('Form owner sub-account is missing or differs from this tab; update refused.');
    const requestedName = name === undefined ? cur.name : name;
    if (typeof requestedName !== 'string' || !requestedName.trim()) throw new Error('Form has no usable name; provide a valid replacement before updating.');
    const fd = buildFormData({ current: cur.formData, fields, submitLabel, onSubmit });
    checkCustomFields(fd.form.fields, L);
    let o;
    try { o = await save('forms', formId, { name: requestedName, formData: fd }); }
    catch { return receipt('form.update', { formId, verified: false, before: summarize(formId, cur),
      warnings: ['Save or verification failed. Check this form by id before retrying; the update may have succeeded.'] }); }
    const out = receipt('form.update', Object.assign(o ? summarize(formId, o) : {}, { formId, verified: !!o && (o._id || o.id) === formId && o.name === requestedName && matchesSaved(fd, o), before: summarize(formId, cur) }));
    if (!o) out.warnings.push('Saved, but the read-back is still stale. Run get(formId) before trusting it.');
    return out;
  }
  async function get(formId) {
    guard();
    const form = (await api('GET', `${SV}/forms/${formId}`)).data.form;
    if (!form || (form._id || form.id) !== formId) throw new Error('Form read-back id did not match the requested form.');
    return summarize(formId, form);
  }
  async function createSurvey({ locationId: L, name, slides, jumps }) {
    guard(L); if (typeof name !== 'string' || !name.trim()) throw new Error('name required');
    const inventory = await list(L);
    if (!inventory.complete.surveys) throw new Error('Survey list is incomplete; create refused. Check the full inventory before retrying.');
    if (inventory.surveys.some((s) => s.name.trim().replace(/\s+/g, ' ').toLowerCase() === name.trim().replace(/\s+/g, ' ').toLowerCase()))
      throw new Error('A survey with this name already exists; create refused.');
    const fd = buildSurveyData({ slides, jumps, themeId: await themeId(L) });
    for (const slide of fd.slides) checkCustomFields(slide.slideData, L);
    const c = await api('POST', `${SV}/surveys/`, { locationId: L, source: 'landing_page' });
    const id = c.data && c.data.survey && (c.data.survey._id || c.data.survey.id);
    if (typeof id !== 'string' || !id.trim()) return receipt('survey.create', { name,
      warnings: ['Create returned no usable id. Check the survey list before retrying; the survey may already exist.'] });
    if (!(await waitForId('surveys', id))) return receipt('survey.create', { surveyId: id, name,
      warnings: ['New survey id is not readable yet; save was not attempted. Check this survey by id before continuing.'] });
    let o;
    try { o = await save('surveys', id, { name, formData: fd }); }
    catch { return receipt('survey.create', { surveyId: id, name,
      warnings: ['Save or post-create verification failed. Check this survey by id before retrying; the create may have succeeded.'] }); }
    const got = o && o.formData && Array.isArray(o.formData.slides) ? o.formData.slides.map((s) => ({ slide: s.slideName, fields: (s.slideData || []).map((f) => f.tag) })) : [];
    const out = receipt('survey.create', { surveyId: id, name, slides: got, verified: !!o && (o._id || o.id) === id && o.name === name && matchesSurvey(fd, o) });
    if (!o) out.warnings.push('Saved, but the read-back is still stale. Read it again before trusting it.');
    return out;
  }

  window.heidiForm = Object.assign(H.expose({ list, create, update, get, createSurvey, field }), { pure: { customText, lintFields, onSubmitAction, buildFormData, buildSurveyData, buildJumps, matchesSaved, matchesSurvey } });
  return 'heidiForm ready';
})();
/* heidi-asset:end */
