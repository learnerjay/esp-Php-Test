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

import ActionHandler from 'action-handler';
const logger = console;

class CaseDetailActionHandler extends ActionHandler {

    close() {
		logger.debug('>>> Entering close()');
        const model = this.view.model;

        model.save({status: 'Closed'}, {patch: true})
            .then(() => {
                Espo.Ui.success(this.view.translate('Closed', 'labels', 'Case'));
            });
			logger.debug('<<< Exiting close()');
    }

    reject() {
		logger.debug('>>> Entering reject()');
        const model = this.view.model;

        model.save({status: 'Rejected'}, {patch: true})
            .then(() => {
                Espo.Ui.success(this.view.translate('Rejected', 'labels', 'Case'));
            });
			logger.debug('<<< Exiting reject()');
    }

    // noinspection JSUnusedGlobalSymbols
    isCloseAvailable() {
		logger.debug('>>> Entering isCloseAvailable()');
		logger.debug('<<< Exiting isCloseAvailable()');
        return this.isStatusAvailable('Closed');
    }

    // noinspection JSUnusedGlobalSymbols
    isRejectAvailable() {
		logger.debug('>>> Entering isRejectAvailable()');
		logger.debug('<<< Exiting isRejectAvailable()');
        return this.isStatusAvailable('Rejected');
    }

    isStatusAvailable(status) {
		logger.debug(`>>> Entering isStatusAvailable(status=${status})`);
        const model = this.view.model;
        const acl = this.view.getAcl();
		logger.debug(`isStatusAvailable(status=${status}): acl → ${acl}`);
        const metadata = this.view.getMetadata();
		logger.debug(`isStatusAvailable(status=${status}): metadata → ${metadata}`);

        /** @type {string[]} */
        const notActualStatuses = metadata.get('entityDefs.Case.fields.status.notActualOptions') || [];
		logger.debug(`isStatusAvailable(status=${status}): notActualStatuses → ${notActualStatuses}`);

        if (notActualStatuses.includes(model.get('status'))) {
            return false;
        }

        if (!acl.check(model, 'edit')) {
            return false;
        }

        if (!acl.checkField(model.entityType, 'status', 'edit')) {
            return false;
        }

        const statusList = metadata.get(['entityDefs', 'Case', 'fields', 'status', 'options']) || [];
		logger.debug(`isStatusAvailable(status=${status}): statusList → ${statusList}`);

        if (!statusList.includes(status)) {
		logger.debug(`<<< Exiting isStatusAvailable(status=${status})`);
            return false;
        }

        return true;
    }
}

export default CaseDetailActionHandler;
