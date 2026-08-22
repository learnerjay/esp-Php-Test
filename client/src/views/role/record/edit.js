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
const logger = console;

class RoleEditRecordView extends EditRecordView {

    tableView = 'views/role/record/table'

    sideView = false
    isWide = true
    stickButtonsContainerAllTheWay = true

    fetch() {
		logger.debug('>>> Entering fetch()');
        const data = super.fetch();

		const _start_fetch = Date.now();
		logger.debug(`fetch(): data → ${data}`);
        data['data'] = this.getTableView().fetchScopeData();
        data['fieldData'] = this.getTableView().fetchFieldData();

		logger.info(`fetch(): API call took ${Date.now() - _start_fetch} ms`);
		logger.debug('<<< Exiting fetch()');
        return data;
    }

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.createView('extra', this.tableView, {
            mode: 'edit',
            selector: '.extra',
            model: this.model,
        }, view => {
            this.listenTo(view, 'change', () => {
                const data = this.fetch();
				const _start_setup = Date.now();
				logger.info(`setup(): API call took ${Date.now() - _start_setup} ms`);

                this.model.setMultiple(data, {ui: true});
            });
        });
		logger.debug('<<< Exiting setup()');
    }

    /**
     * @return {import('./table').default}
     */
    getTableView() {
		logger.debug('>>> Entering getTableView()');
		logger.debug('<<< Exiting getTableView()');
        return this.getView('extra');
    }
}

export default RoleEditRecordView;
