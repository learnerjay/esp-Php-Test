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

export default class extends DetailRecordView {

    duplicateAction = true

    setupActionItems() {
		logger.debug('>>> Entering setupActionItems()');
        super.setupActionItems();

        if (!this.getAcl().checkModel(this.model, 'edit')) {
            return;
        }

        const historyStatusList = this.getMetadata().get(`scopes.${this.entityType}.historyStatusList`) || [];

        if (
            !historyStatusList.includes('Held') ||
            !historyStatusList.includes('Not Held')
        ) {
			logger.debug(`setupActionItems(): historyStatusList → ${historyStatusList}`);
            return;
        }

        this.dropdownItemList.push({
            'label': 'Set Held',
            'name': 'setHeld',
            onClick: () => this.actionSetHeld(),
            iconClass: 'fas fa-check',
        });

        this.dropdownItemList.push({
            'label': 'Set Not Held',
            'name': 'setNotHeld',
            onClick: () => this.actionSetNotHeld(),
        });

        const control = () => {
			logger.debug('>>> Entering control()');
            if (
                historyStatusList.includes(this.model.attributes.status) ||
                !this.getAcl().checkModel(this.model, 'edit')
            ) {
                this.hideActionItem('setHeld');
                this.hideActionItem('setNotHeld');
            } else {
                this.showActionItem('setHeld');
                this.showActionItem('setNotHeld');
				logger.debug('<<< Exiting control()');
            }
        };

        control();

        this.model.onSync({
            owner: this,
            callback: () => control(),
        });
		logger.debug('<<< Exiting setupActionItems()');
    }

    manageAccessEdit(second) {
		logger.debug(`>>> Entering manageAccessEdit(second=${second})`);
        super.manageAccessEdit(second);

        if (second) {
            if (!this.getAcl().checkModel(this.model, 'edit', true)) {
                this.hideActionItem('setHeld');
                this.hideActionItem('setNotHeld');
				logger.debug(`<<< Exiting manageAccessEdit(second=${second})`);
            }
        }
    }

    actionSetHeld() {
		logger.debug('>>> Entering actionSetHeld()');
        this.model.save({status: 'Held'}, {patch: true})
            .then(() => {
                Espo.Ui.success(this.translate('Saved'));
            });
			logger.debug('<<< Exiting actionSetHeld()');
    }

    actionSetNotHeld() {
		logger.debug('>>> Entering actionSetNotHeld()');
        this.model.save({status: 'Not Held'}, {patch: true})
            .then(() => {
                Espo.Ui.success(this.translate('Saved'));
            });
			logger.debug('<<< Exiting actionSetNotHeld()');
    }
}
