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

import View from 'view';
const logger = console;

/** @module modules/crm/views/calendar/mode-buttons */

class CalendarModeButtons extends View {

    template = 'crm:calendar/mode-buttons'

    visibleModeListCount = 3

    data() {
		logger.debug('>>> Entering data()');
        const scopeFilterList = Espo.Utils.clone(this.scopeList);
        scopeFilterList.unshift('all');
		logger.debug(`data(): scopeFilterList → ${scopeFilterList}`);

        const scopeFilterDataList = [];

        this.scopeList.forEach(scope => {
            const o = {scope: scope};

            if (!this.getCalendarParentView().enabledScopeList.includes(scope)) {
                o.disabled = true;
				logger.debug(`data(): o.disabled → ${o.disabled}`);
            }

            scopeFilterDataList.push(o);
        });

		logger.debug('<<< Exiting data()');
        return {
            mode: this.mode,
            visibleModeDataList: this.getVisibleModeDataList(),
            hiddenModeDataList: this.getHiddenModeDataList(),
            scopeFilterDataList: scopeFilterDataList,
            isCustomViewAvailable: this.isCustomViewAvailable,
            hasMoreItems: this.isCustomViewAvailable,
            hasWorkingTimeCalendarLink: this.getAcl().checkScope('WorkingTimeCalendar'),
        };
    }

    /**
     * @return {
     *     import('modules/crm/views/calendar/calendar').default|
     *     import('modules/crm/views/calendar/timeline').default
     * }
     */
    getCalendarParentView() {
		logger.debug('>>> Entering getCalendarParentView()');
        // noinspection JSValidateTypes
		logger.debug('<<< Exiting getCalendarParentView()');
        return this.getParentView();
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.isCustomViewAvailable = this.options.isCustomViewAvailable;
        this.modeList = this.options.modeList;
        this.scopeList = this.options.scopeList;
		logger.debug(`setup(): this.isCustomViewAvailable → ${this.isCustomViewAvailable}`);
		logger.debug(`setup(): this.modeList → ${this.modeList}`);
        this.mode = this.options.mode;
    }

    /**
     * @param {boolean} [originalOrder]
     * @return {Object.<string, *>[]}
     */
    getModeDataList(originalOrder) {
		logger.debug(`>>> Entering getModeDataList(originalOrder=${originalOrder})`);
        const list = [];

        this.modeList.forEach(name => {
            const o = {
                mode: name,
                label: this.translate(name, 'modes', 'Calendar'),
                labelShort: this.translate(name, 'modes', 'Calendar').substring(0, 2),
            };

            list.push(o);
        });

        if (this.isCustomViewAvailable) {
            (this.getPreferences().get('calendarViewDataList') || []).forEach(item => {
                item = Espo.Utils.clone(item);

                item.mode = 'view-' + item.id;
				logger.debug(`getModeDataList(originalOrder=${originalOrder}): item.mode → ${item.mode}`);
                item.label = item.name;
				logger.debug(`getModeDataList(originalOrder=${originalOrder}): item.label → ${item.label}`);
                item.labelShort = (item.name || '').substring(0, 2);
                list.push(item);
            });
        }

        if (originalOrder) {
            return list;
        }

        let currentIndex = -1;

        list.forEach((item, i) => {
            if (item.mode === this.mode) {
                currentIndex = i;
            }
        });

		logger.debug(`<<< Exiting getModeDataList(originalOrder=${originalOrder})`);
        return list;
    }

    getVisibleModeDataList() {
		logger.debug('>>> Entering getVisibleModeDataList()');
        const fullList = this.getModeDataList();

		logger.debug(`getVisibleModeDataList(): fullList → ${fullList}`);
        const current = fullList.find(it => it.mode === this.mode);
		logger.debug(`getVisibleModeDataList(): current → ${current}`);

        const list = fullList.slice(0, this.visibleModeListCount);
		logger.debug(`getVisibleModeDataList(): list → ${list}`);

        if (current && !list.find(it => it.mode === this.mode)) {
            list.push(current);
        }

		logger.debug('<<< Exiting getVisibleModeDataList()');
        return list;
    }

    getHiddenModeDataList() {
		logger.debug('>>> Entering getHiddenModeDataList()');
        const fullList = this.getModeDataList();

		logger.debug(`getHiddenModeDataList(): fullList → ${fullList}`);
        const list = [];

        fullList.forEach((o, i) => {
            if (i < this.visibleModeListCount) {
                return;
            }

            list.push(o);
        });

		logger.debug('<<< Exiting getHiddenModeDataList()');
        return list;
    }
}

export default CalendarModeButtons;
