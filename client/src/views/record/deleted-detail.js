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

import DetailRecordView from 'views/record/detail';
const logger = console;

class DeletedDetailRecordView extends DetailRecordView {

    bottomView = null

    sideView = 'views/record/deleted-detail-side'

    setupBeforeFinal() {
		logger.debug('>>> Entering setupBeforeFinal()');
        super.setupBeforeFinal();

        this.buttonList = [];
		logger.debug('<<< Exiting setupBeforeFinal()');
        this.dropdownItemList = [];

        this.addDropdownItem({
            name: 'restoreDeleted',
            label: 'Restore'
        });
		logger.debug(`setupBeforeFinal(): this.buttonList → ${this.buttonList}`);
    }

    // noinspection JSUnusedGlobalSymbols
    actionRestoreDeleted() {
		logger.debug('>>> Entering actionRestoreDeleted()');
        Espo.Ui.notifyWait();

        Espo.Ajax
            .postRequest(this.model.entityType + '/action/restoreDeleted', {id: this.model.id})
            .then(() => {
                Espo.Ui.notify(false);

                this.model.set('deleted', false);
                this.model.trigger('after:restore-deleted');
            });
			logger.debug('<<< Exiting actionRestoreDeleted()');
    }
}

export default DeletedDetailRecordView;
