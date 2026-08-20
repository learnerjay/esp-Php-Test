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

import ModalView from 'views/modal';
const logger = console;

export default class extends ModalView {

    template = 'admin/extensions/ready'
    cssName = 'ready-modal'
    createButton = true

    data() {
		logger.debug('>>> Entering data()');
		logger.debug('<<< Exiting data()');
        return {
            version: this.upgradeData.version,
            text: this.translate('installExtension', 'messages', 'Admin')
                .replace('{version}', this.upgradeData.version)
                .replace('{name}', this.upgradeData.name)
        };
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.buttonList = [
            {
                name: 'run',
                text: this.translate('Install', 'labels', 'Admin'),
                style: 'danger',
                onClick: () => this.actionRun(),
            },
            {
                name: 'cancel',
                label: 'Cancel',
            },
        ];

		logger.debug(`setup(): this.buttonList → ${this.buttonList}`);
        this.upgradeData = this.options.upgradeData;

		logger.debug(`setup(): this.upgradeData → ${this.upgradeData}`);
        this.headerText = this.getLanguage().translate('Ready for installation', 'labels', 'Admin');
		logger.debug('<<< Exiting setup()');
    }

    actionRun() {
		logger.debug('>>> Entering actionRun()');
        this.trigger('run');
        this.remove();
		logger.debug('<<< Exiting actionRun()');
    }
}
