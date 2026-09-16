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

import EditRecordView from 'views/record/edit';
import Detail from 'views/inbound-email/record/detail';
const logger = console;

export default class extends EditRecordView {

    hasModifyDetailLayout = true

    setup() {
		logger.info('>>> Entering setup()');
        super.setup();

        Detail.prototype.setupFieldsBehaviour.call(this);
        Detail.prototype.initSslFieldListening.call(this);

        if (Detail.prototype.wasFetched.call(this)) {
            this.setFieldReadOnly('fetchSince');
			logger.info('<<< Exiting setup()');
        }
    }

    modifyDetailLayout(layout) {
		logger.info(`>>> Entering modifyDetailLayout(layout=${layout})`);
        Detail.prototype.modifyDetailLayout.call(this, layout);
		logger.info(`<<< Exiting modifyDetailLayout(layout=${layout})`);
    }

    controlStatusField() {
		logger.info('>>> Entering controlStatusField()');
        Detail.prototype.controlStatusField.call(this);
		logger.info('<<< Exiting controlStatusField()');
    }

    initSmtpFieldsControl() {
		logger.info('>>> Entering initSmtpFieldsControl()');
        Detail.prototype.initSmtpFieldsControl.call(this);
		logger.info('<<< Exiting initSmtpFieldsControl()');
    }

    controlSmtpFields() {
		logger.info('>>> Entering controlSmtpFields()');
        Detail.prototype.controlSmtpFields.call(this);
		logger.info('<<< Exiting controlSmtpFields()');
    }

    controlSentFolderField() {
		logger.info('>>> Entering controlSentFolderField()');
        Detail.prototype.controlSentFolderField.call(this);
		logger.info('<<< Exiting controlSentFolderField()');
    }

    controlSmtpAuthField() {
		logger.info('>>> Entering controlSmtpAuthField()');
        Detail.prototype.controlSmtpAuthField.call(this);
		logger.info('<<< Exiting controlSmtpAuthField()');
    }

    wasFetched() {
		logger.info('>>> Entering wasFetched()');
        Detail.prototype.wasFetched.call(this);
		logger.info('<<< Exiting wasFetched()');
    }
}
