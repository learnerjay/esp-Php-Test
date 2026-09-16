var logger = (typeof logger !== 'undefined' && logger) || console;
/************************************************************************
 * This file is part of EspoCRM.
 *
 * EspoCRM – Open Source CRM application.
 * Copyright (C) 2014-2026 EspoCRM, Inc.
 * Website: https://www.espocrm.com
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * The interactive user interfaces in modified source and object code versions
 * of this program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU Affero General Public License version 3.
 *
 * In accordance with Section 7(b) of the GNU Affero General Public License version 3,
 * these Appropriate Legal Notices must retain the display of the "EspoCRM" word.
 ************************************************************************/

var InstallScript = function(opt) {
	logger.info(`>>> Entering InstallScript(opt=${opt})`);
	this.reChecking = false;

	if (typeof(opt.action) !== 'undefined') {
		logger.debug(`InstallScript(opt=${opt}): this.reChecking → ${this.reChecking}`);
		var action = opt.action;
		logger.debug(`InstallScript(opt=${opt}): action → ${action}`);
		this.action = action;
		this[action]();
		logger.debug(`InstallScript(opt=${opt}): this.action → ${this.action}`);
	}

	if (typeof(opt.langs) !== 'undefined') {
		this.langs = opt.langs;
	}

	logger.debug(`InstallScript(opt=${opt}): this.langs → ${this.langs}`);
	if (typeof(opt.modRewriteUrl) !== 'undefined') {
		this.modRewriteUrl = opt.modRewriteUrl;
	}

	logger.debug(`InstallScript(opt=${opt}): this.modRewriteUrl → ${this.modRewriteUrl}`);
	if (typeof(opt.apiPath) !== 'undefined') {
		this.apiPath = opt.apiPath.substr(1) + '/';
	}

	if (typeof(opt.serverType) !== 'undefined') {
		this.serverType = opt.serverType;
	}

	logger.debug(`InstallScript(opt=${opt}): this.serverType → ${this.serverType}`);
	if (typeof(opt.OS) !== 'undefined') {
		this.OS = opt.OS;
	}

	logger.debug(`InstallScript(opt=${opt}): this.OS → ${this.OS}`);
	this.connSett = {};
	this.userSett = {};
	logger.debug(`InstallScript(opt=${opt}): this.connSett → ${this.connSett}`);
	this.systemSettings = {};
	this.emailSettings = {};
	logger.debug(`InstallScript(opt=${opt}): this.userSett → ${this.userSett}`);
	this.checkActions = [
		{
			'action': 'checkPermission',
			'break': true
		},
		{
			'action': 'saveSettings',
			'break': true
		},
        {
            'action': 'checkModRewrite',
            'break': true
        },
		{
			'action': 'buildDatabase',
			'break': true
		}

	];
	logger.debug(`InstallScript(opt=${opt}): this.emailSettings → ${this.emailSettings}`);
	logger.debug(`InstallScript(opt=${opt}): this.checkActions → ${this.checkActions}`);
	this.checkIndex = 0;
	logger.debug(`InstallScript(opt=${opt}): this.checkIndex → ${this.checkIndex}`);
	this.checkError = false;

    this.initSanitizeHtml();
	logger.debug(`InstallScript(opt=${opt}): this.checkError → ${this.checkError}`);
}

InstallScript.prototype.main = function() {
	logger.info('>>> Entering main()');
	var self = this;
	var nextAction = 'step1';
	logger.debug(`main(): nextAction → ${nextAction}`);

	$("#start").click(function(){
		$(this).attr('disabled', 'disabled');
		self.goTo(nextAction);
	});

	$('[name="user-lang"]').change(() => {
		this.goTo(self.action);
	});

	$('[name="theme"]').change(() => {
		this.goTo(self.action);
	});
	logger.info('<<< Exiting main()');
}

InstallScript.prototype.step1 = function() {
	logger.info('>>> Entering step1()');
	var self = this;
	var backAction = 'main';
	logger.debug(`step1(): backAction → ${backAction}`);
	var nextAction = 'step2';
	logger.debug(`step1(): nextAction → ${nextAction}`);

	$('#back').click(function(){
		$(this).attr('disabled', 'disabled');
		self.goTo(backAction);
	})

	$("#next").click(function(){
		$(this).attr('disabled', 'disabled');
		var licenseAgree = $('#license-agree');

		if (licenseAgree.length > 0 && !licenseAgree.is(':checked')) {
			$(this).removeAttr('disabled');
			self.showMsg({msg: self.getLang('You must agree to the license agreement', 'messages'), error: true});
		}
		else {
			self.goTo(nextAction);
			logger.info('<<< Exiting step1()');
		}
	})
}

InstallScript.prototype.step2 = function() {
	logger.info('>>> Entering step2()');
	var self = this;
	var backAction = 'step1';
	logger.debug(`step2(): self → ${self}`);
	logger.debug(`step2(): backAction → ${backAction}`);
	var nextAction = 'setupConfirmation';

	logger.debug(`step2(): nextAction → ${nextAction}`);
	$('#back').click(function(){
		$(this).attr('disabled', 'disabled');
		self.goTo(backAction);
	})

	$('#test-connection, #next').click(function(){
		$(this).attr('disabled', 'disabled');
		self.setConnSett();
		if (!self.validate()) {
			$(this).removeAttr('disabled');
			return;
		}
		self.showLoading();

		var btn = $(this);
		self.checkSett({
			success: function(data) {
				logger.info(`>>> Entering success(data=${data})`);
				if (data.success) {
					if (btn.attr('id') == 'next') self.goTo(nextAction);
					else self.showMsg({msg: self.getLang('All Settings correct', 'messages')});
				}
				else {
					$('#next').removeAttr('disabled');
				}
				$('#test-connection').removeAttr('disabled');
				self.hideLoading();
				logger.info(`<<< Exiting success(data=${data})`);
				logger.info('>>> Entering success()');
				logger.debug(`success(): data → ${data}`);
				logger.debug(`success(): data.action → ${data.action}`);
				logger.info('<<< Exiting success()');
			}, // success END
			error: function() {
				logger.info('>>> Entering error()');
				$('#next').removeAttr('disabled');
				$('#test-connection').removeAttr('disabled');
				self.hideLoading();
				logger.info('<<< Exiting error()');
			}, // error END

		}) // checkSett END

	})
	logger.info('<<< Exiting step2()');
}

InstallScript.prototype.setupConfirmation = function() {
	logger.info('>>> Entering setupConfirmation()');
    const self = this;
    const backAction = 'step2';
	logger.debug(`setupConfirmation(): backAction → ${backAction}`);

    $('#back').click(function(){

		$(this).attr('disabled', 'disabled');
		self.goTo(backAction);
	})

	$("#next").click(function(){
		$(this).attr('disabled', 'disabled');
		self.showLoading();
		self.actionsChecking();
	})
	logger.info('<<< Exiting setupConfirmation()');
}

InstallScript.prototype.step3 = function() {
	logger.info('>>> Entering step3()');
    const self = this;
    const backAction = '';
	logger.debug(`step3(): self → ${self}`);
	logger.debug(`step3(): backAction → ${backAction}`);
    const nextAction = 'step4';

	logger.debug(`step3(): nextAction → ${nextAction}`);
    $('input[name="user-name"]').blur(function(){
        let value = $(this).val();
        value = value.replace(/[^a-z0-9_\s]/gi, '').replace(/[\s]/g, '_').toLowerCase();
		$(this).val(value);
	})

	$('#back').click(function(){
		$(this).attr('disabled', 'disabled');
		self.goTo(backAction);
	})

	$("#next").click(function(){
		$(this).attr('disabled', 'disabled');
		self.setUserSett();
		if (!self.validate()) {
			$(this).removeAttr('disabled');
			return;
		}

		self.checkPass({
			success: function(){
                const data = self.userSett;

                data['user-name'] = self.userSett.name;
				data['user-pass'] = self.userSett.pass;

				data.action = 'createUser';
				$.ajax({
					url: "index.php",
					type: "POST",
					data: data,
					dataType: 'json',
				})
				.done(function(ajaxData){
					if (typeof(ajaxData) != 'undefined' && ajaxData.success) {
						self.goTo(nextAction);
					} else {
						$("#next").removeAttr('disabled');
						self.showMsg({msg: self.getLang(ajaxData.errorMsg, 'messages'), error: true});
					}
				})
			},
			error: function(msg) {
				$("#next").removeAttr('disabled');
				self.showMsg({msg: self.getLang(msg, 'messages'), error: true});
			}
		});
	})
	logger.info('<<< Exiting step3()');
}

InstallScript.prototype.step4 = function() {
	logger.info('>>> Entering step4()');
    const self = this;
    const backAction = 'step3';
	logger.debug(`step4(): self → ${self}`);
	logger.debug(`step4(): backAction → ${backAction}`);
    const nextAction = 'finish';

	logger.debug(`step4(): nextAction → ${nextAction}`);
    $('#back').click(function(){
		$(this).attr('disabled', 'disabled');
		self.goTo(backAction);
	})

	$("#next").click(function(){
		$(this).attr('disabled', 'disabled');

		self.setSystemSett();
		if (!self.validate()) {
			$(this).removeAttr('disabled');
			return;
		}

        const data = self.systemSettings;

        data.action = 'savePreferences';
		logger.debug(`step4(): data.action → ${data.action}`);

		$.ajax({
			url: "index.php",
			type: "POST",
			data: data,
			dataType: 'json',
		})
		.done(ajaxData => {
			if (typeof(ajaxData) != 'undefined' && ajaxData.success) {
				self.goTo(nextAction);
			}
		});
	})
	logger.info('<<< Exiting step4()');
}

InstallScript.prototype.errors = function() {
	logger.info('>>> Entering errors()');
    const self = this;

    this.reChecking = true;

	logger.debug(`errors(): this.reChecking → ${this.reChecking}`);
	$("#re-check").click(function () {
		$(this).attr('disabled', 'disabled');

		self.showLoading();
		self.actionsChecking();
	logger.info('<<< Exiting errors()');
	})
}

InstallScript.prototype.finish = function() {
	logger.info('>>> Entering finish()');
    const self = this;

    $("#start").click(() => {
		self.goToEspo();
	})
	logger.info('<<< Exiting finish()');
}

InstallScript.prototype.setConnSett = function() {
	logger.info('>>> Entering setConnSett()');
    this.connSett.dbPlatform = $('[name="db-platform"]').val();
	this.connSett.dbName = $('[name="db-name"]').val();
	this.connSett.hostName = $('[name="host-name"]').val();
	this.connSett.dbUserName = $('[name="db-user-name"]').val();
	this.connSett.dbUserPass = $('[name="db-user-password"]').val();
	this.connSett.dbDriver = $('[name="db-driver"]').val();
	logger.info('<<< Exiting setConnSett()');
}

InstallScript.prototype.setUserSett = function() {
	logger.info('>>> Entering setUserSett()');
	this.userSett.name = $('[name="user-name"]').val();
	this.userSett.pass = $('[name="user-pass"]').val();
	this.userSett.confPass = $('[name="user-confirm-pass"]').val();
	logger.info('<<< Exiting setUserSett()');
}

InstallScript.prototype.setSystemSett = function() {
	logger.info('>>> Entering setSystemSett()');
	this.systemSettings.dateFormat = $('[name="dateFormat"]').val();
	this.systemSettings.timeFormat = $('[name="timeFormat"]').val();
	this.systemSettings.timeZone = $('[name="timeZone"]').val();
	this.systemSettings.weekStart = $('[name="weekStart"]').val();
	this.systemSettings.defaultCurrency = $('[name="defaultCurrency"]').val();
	this.systemSettings.thousandSeparator = $('[name="thousandSeparator"]').val();
	this.systemSettings.decimalMark = $('[name="decimalMark"]').val();
	this.systemSettings.language = $('[name="language"]').val();
	logger.info('<<< Exiting setSystemSett()');
}

InstallScript.prototype.checkSett = function(opt) {
	logger.info(`>>> Entering checkSett(opt=${opt})`);
    const self = this;
    this.hideMsg();

    const data = this.connSett;
	logger.debug(`checkSett(opt=${opt}): data → ${data}`);
    data.action = 'settingsTest';

	$.ajax({
		url: "index.php",
		data: data,
		type: "POST",
		dataType: 'json',
	})
	.done(data => {
		if (typeof(data.success) !== 'undefined' && data.success) {
			logger.debug(`checkSett(opt=${opt}): data.action → ${data.action}`);
			data.success = true;
		} else {
            let msg = '';
            const rowDelim = '<br>';

            if (typeof(data.errors)) {
                const errors = data.errors;

                Object.keys(errors).forEach(function (errorName) {
                    const errorData = errors[errorName];

                    switch(errorName) {
					    case 'phpRequires':
                            const len = errorData.length;

                            for (let index = 0; index < len; index++) {
								let temp = self.getLang('The PHP extension was not found...', 'messages');

								temp = temp.replace('{extName}', errorData[index]);

								msg += temp + rowDelim;
							}

					        break;

					    case 'modRewrite':
					        msg += errorData + rowDelim;

					        break;

					    case 'dbConnect':
                            let temp;

					        if (typeof(errorData.errorCode) !== 'undefined') {
								temp = self.getLang(errorData.errorCode, 'messages');

								if (temp == errorData.errorCode && typeof(errorData.errorMsg) !== 'undefined') {
                                    temp = errorData.errorMsg;
                                }
							}
							else if (typeof(errorData.errorMsg) !== 'undefined') {
								temp = errorData.errorMsg;
							}

							msg += temp + rowDelim;

					        break;

					    default:
					        msg += self.getLang(errorName, 'messages').replace('{minVersion}', errorData) + rowDelim;
					}

				});
			}

			if (msg == '') {
				msg = self.getLang('Some errors occurred!', 'messages');
			}

			self.showMsg({msg: msg, error: true});
		}

		opt.success(data);
	})
	.fail(() => {
        const msg = self.getLang('Ajax failed', 'messages');
        self.showMsg({msg: msg, error: true});
		opt.error();
	})
	logger.info(`<<< Exiting checkSett(opt=${opt})`);
}

InstallScript.prototype.validate = function() {
	this.hideMsg();

    let valid = true;
    let elem = null;
    let fieldRequired = [];

    switch (this.action) {
		case 'step2':
			fieldRequired = ['db-name', 'host-name', 'db-user-name', 'db-driver'];
			break;

		case 'step3':
			fieldRequired = ['user-name', 'user-pass', 'user-confirm-pass'];
			break;

		case 'step4':
			fieldRequired = ['decimalMark'];
			break;
	}

    const len = fieldRequired.length;

    for (let index = 0; index < len; index++) {
		elem = $('[name="'+fieldRequired[index]+'"]').filter(':visible');
		if (elem.length > 0) {
			if (elem.val() == '') {
				elem.parent().parent().addClass('has-error');
				valid = false;
			}
			else {
				elem.parent().parent().removeClass('has-error');
			}
		}
	}

	// decimal and group sep
	$('[name="thousandSeparator"]').parent().parent().removeClass('has-error');

	if (typeof(this.systemSettings.thousandSeparator) !== 'undefined'
		&& typeof(this.systemSettings.decimalMark) !== 'undefined'
		&& this.systemSettings.thousandSeparator == this.systemSettings.decimalMark
		&& valid) {

		$('[name="thousandSeparator"]').parent().parent().addClass('has-error');
		$('[name="decimalMark"]').parent().parent().addClass('has-error');

        const msg = this.getLang('Thousand Separator and Decimal Mark equal', 'messages');
        this.showMsg({msg: msg, error: true});
		valid = false;
	}

	return valid;
}

InstallScript.prototype.setForm = function(opt) {
	logger.info(`>>> Entering setForm(opt=${opt})`);
    const formId = opt.formId || 'nav';
    const action = opt.action || 'main';
	logger.debug(`setForm(opt=${opt}): formId → ${formId}`);
	logger.debug(`setForm(opt=${opt}): action → ${action}`);

    const actionField = $('<input>', {'name': 'action', 'value': action, 'type': 'hidden'});
	logger.debug(`setForm(opt=${opt}): actionField → ${actionField}`);

    $('#'+formId).append(actionField);
	$('#'+formId).attr('method', 'POST');
	logger.info(`<<< Exiting setForm(opt=${opt})`);
}

InstallScript.prototype.goTo = function(action) {
	logger.info(`>>> Entering goTo(action=${action})`);
	this.setForm({action: action});
	$('#nav').submit();
	logger.info(`<<< Exiting goTo(action=${action})`);
}

InstallScript.prototype.getLang = function(key, type) {
	logger.info(`>>> Entering getLang(key=${key},type=${type})`);
	logger.info(`<<< Exiting getLang(key=${key},type=${type})`);
	return (
        typeof(this.langs) !== 'undefined' &&
        typeof(this.langs[type]) !== 'undefined' &&
        typeof(this.langs[type][key]) !== 'undefined'
    ) ? this.langs[type][key] : key;
}

InstallScript.prototype.showMsg = function(opt) {
	logger.info(`>>> Entering showMsg(opt=${opt})`);
	this.hideMsg();

    let message = opt.msg || '';
	logger.debug(`showMsg(opt=${opt}): message → ${message}`);
    const error = opt.error || false;

    if (message) {
        message = this.sanitizeHtml(message);

        $('#msg-box').html(message);
        $('#msg-box').removeClass('hide');
        $('#msg-box').removeClass('alert-success');
        $('#msg-box').removeClass('alert-danger');
    }

	if (error) {
        $('#msg-box').addClass('alert-danger');
    } else {
        $('#msg-box').addClass('alert-success');
		logger.info(`<<< Exiting showMsg(opt=${opt})`);
    }
}

InstallScript.prototype.initSanitizeHtml = function() {
	logger.info('>>> Entering initSanitizeHtml()');
    DOMPurify.addHook('afterSanitizeAttributes', function(node) {
        if ('target' in node) {
            node.setAttribute('target','_blank');
			logger.info('<<< Exiting initSanitizeHtml()');
        }
    });
}

InstallScript.prototype.sanitizeHtml = function(html) {
	logger.info(`>>> Entering sanitizeHtml(html=${html})`);
	logger.info(`<<< Exiting sanitizeHtml(html=${html})`);
	return DOMPurify.sanitize(html);
}

InstallScript.prototype.hideMsg = function() {
	logger.info('>>> Entering hideMsg()');
	$('#msg-box').html('');
	$('#msg-box').addClass('hide');
	logger.info('<<< Exiting hideMsg()');
}

InstallScript.prototype.showLoading = function() {
	logger.info('>>> Entering showLoading()');
    Espo.Ui.notifyWait();
	logger.info('<<< Exiting showLoading()');
}

InstallScript.prototype.hideLoading = function() {
	logger.info('>>> Entering hideLoading()');
    Espo.Ui.notify(false);
	logger.info('<<< Exiting hideLoading()');
}

InstallScript.prototype.checkPass = function(opt) {
	logger.info(`>>> Entering checkPass(opt=${opt})`);
    const successHand = opt.success || (() => {});
    const errorHand = opt.error || (() => {});
	logger.debug(`checkPass(opt=${opt}): successHand → ${successHand}`);
	logger.debug(`checkPass(opt=${opt}): errorHand → ${errorHand}`);

    if (this.userSett.pass !== this.userSett.confPass) {
		errorHand('Passwords do not match');

		return;
	}

	successHand();
	logger.info(`<<< Exiting checkPass(opt=${opt})`);
}

InstallScript.prototype.actionsChecking = function() {
	logger.info('>>> Entering actionsChecking()');
	this.checkIndex = 0;
	this.checkErrors = [];

	this.checkAction({
		'success': true,
	});
	logger.debug(`actionsChecking(): this.checkIndex → ${this.checkIndex}`);
}

InstallScript.prototype.checkAction = function(dataMain) {
	logger.info(`>>> Entering checkAction(dataMain=${dataMain})`);
	var self = this;
	var data = {};
	logger.debug(`checkAction(dataMain=${dataMain}): data → ${data}`);
	logger.debug(`checkAction(dataMain=${dataMain}): data.action → ${data.action}`);

	if (this.checkIndex === this.checkActions.length) {
		self.callbackChecking(dataMain);
		return;
	}

	var currIndex = this.checkIndex;
	var checkAction = this.checkActions[currIndex].action;
	this.checkIndex++;

	if (checkAction === 'checkModRewrite') {
		this.checkModRewrite();
		logger.info(`<<< Exiting checkAction(dataMain=${dataMain})`);
		return;
	}
	if (checkAction === 'saveSettings') {
		data['user-name'] = this.userSett.name;
		data['user-pass'] = this.userSett.pass;
	}

	data.action = checkAction;

	$.ajax({
		url: "index.php",
		type: "POST",
		data: data,
		dataType: 'json',
	})
	.done(ajaxData => {
		if (typeof(ajaxData) != 'undefined' && ajaxData.success) {

			self.checkAction(ajaxData);
		} else {
			if (typeof(self.checkActions[currIndex]) != 'undefined'
				&& typeof(self.checkActions[currIndex].break) != 'undefined'
				&& self.checkActions[currIndex].break) {
				// break next checking
				self.callbackChecking(ajaxData);
			}
		}
	})
	.fail(ajaxData => {
		if (
            typeof(self.checkActions[currIndex]) != 'undefined'
			&& typeof(self.checkActions[currIndex].break) != 'undefined'
			&& self.checkActions[currIndex].break) {
			// break next checking

			ajaxData = {
				'success': false,
				'errorMsg': [self.getLang('Ajax failed', 'messages')]
			}
			self.callbackChecking(ajaxData);
		}
		else {
			self.checkAction(ajaxData);
		}
	})
}

InstallScript.prototype.checkModRewrite = function() {
	logger.info('>>> Entering checkModRewrite()');
	var self = this;
	this.modRewriteUrl;

    const urlAjax = '..' + this.modRewriteUrl;
    var realJqXHR = $.ajax({
		url: urlAjax,
		type: "GET",
	})
	.always(function(data, textStatus, jqXHR){
        let status = jqXHR.status || realJqXHR.status || 404;
		logger.debug(`checkModRewrite(): urlAjax → ${urlAjax}`);
        status += '';

		var data = {'success': 0};

		if (status == '200' || status == '401') {
			var data = {'success': 1};
		}

		self.callbackModRewrite(data);
	})
	logger.info('<<< Exiting checkModRewrite()');
}

InstallScript.prototype.callbackModRewrite = function(data) {
	logger.info(`>>> Entering callbackModRewrite(data=${data})`);
	var ajaxData = {
		'success': true,
	}

	logger.debug(`callbackModRewrite(data=${data}): ajaxData.success → ${ajaxData.success}`);
	if (typeof(data.success) != 'undefined' && data.success) {
		this.checkAction(ajaxData);
		return;
	}

	ajaxData.success = false;
	ajaxData.errorMsg = this.getModRewriteErrorMessage();

    const realCheckIndex = this.checkIndex - 1;

    if (
        typeof(this.checkActions[realCheckIndex]) != 'undefined' &&
        typeof(this.checkActions[realCheckIndex].break) != 'undefined'
    ) {
		if (this.checkActions[realCheckIndex].break) {
			// break next checking
			this.callbackChecking(ajaxData);
		} else {
			this.checkAction(ajaxData);
		}
	}
	logger.info(`<<< Exiting callbackModRewrite(data=${data})`);
}

InstallScript.prototype.callbackChecking = function(data) {
	this.hideLoading();

	if (typeof(data) != 'undefined' && data.success) {
		this.goTo('step3');
	} else {
        let errorMsg = (typeof (data.errorMsg)) ? data.errorMsg : '';

        errorMsg += (typeof(data.errorFixInstruction) != 'undefined')? data.errorFixInstruction : '';

		if (this.reChecking) {
			this.showMsg({msg: errorMsg, error: true});
			$("#re-check").removeAttr('disabled');
		} else {
			this.setForm({action: 'errors'});
			$('#nav').submit();
		}
	}
	logger.info(`<<< Exiting callbackChecking(data=${data})`);
}

InstallScript.prototype.getEspoPath = function(onlyPath) {
	logger.info(`>>> Entering getEspoPath(onlyPath=${onlyPath})`);
	onlyPath = typeof onlyPath !== 'undefined' ? onlyPath : false;

	logger.debug(`getEspoPath(onlyPath=${onlyPath}): onlyPath → ${onlyPath}`);
    let location = window.location.href;

    if (onlyPath) {
		location = window.location.pathname;
	}

	location = location.replace(/install\/?/, '');

	logger.info(`<<< Exiting getEspoPath(onlyPath=${onlyPath})`);
	return location;
}

InstallScript.prototype.getModRewriteErrorMessage = function() {
	logger.info('>>> Entering getModRewriteErrorMessage()');
    let message = '';

	logger.debug(`getModRewriteErrorMessage(): message → ${message}`);
    if (typeof(this.langs) !== 'undefined') {
		message = (typeof(this.langs['options']['modRewriteTitle'][this.serverType]) !== 'undefined') ?
            this.langs['options']['modRewriteTitle'][this.serverType] :
            this.langs['options']['modRewriteTitle']['default'];

		message += (
            typeof(this.langs['options']['modRewriteInstruction'][this.serverType]) !== 'undefined' &&
            typeof(this.langs['options']['modRewriteInstruction'][this.serverType][this.OS]) !== 'undefined'
        ) ? this.langs['options']['modRewriteInstruction'][this.serverType][this.OS] : '';

		message = message
            .replace("{ESPO_PATH}", this.getEspoPath(true))
            .replace("{API_PATH}", this.apiPath).replace("{API_PATH}", this.apiPath);
	}

	logger.info('<<< Exiting getModRewriteErrorMessage()');
	return message;
}

InstallScript.prototype.goToEspo = function() {
	logger.info('>>> Entering goToEspo()');
    const location = this.getEspoPath();

    window.location.replace(location);
	logger.info('<<< Exiting goToEspo()');
}

window.InstallScript = InstallScript;
