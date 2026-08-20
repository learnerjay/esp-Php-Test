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

/** @module views/notification/record/list */

import ListExpandedRecordView from 'views/record/list-expanded';
const logger = console;

class NotificationListRecordView extends ListExpandedRecordView {

    /**
     * @protected
     * @type {boolean}
     */
    hasStars = true

    /**
     * @protected
     * @type {string}
     */
    starredAttribute = 'isNotRead'

    /**
     * @name collection
     * @type module:collections/note
     * @memberOf NotificationListRecordView#
     */
    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.listenTo(this.collection, 'sync', (c, r, options) => {
            if (!options.fetchNew) {
                return;
            }

            const lengthBeforeFetch = options.lengthBeforeFetch || 0;

            if (lengthBeforeFetch === 0) {
                this.reRender();

                return;
            }

            const $list = this.$el.find(this.listContainerEl);

            const rowCount = this.collection.length - lengthBeforeFetch;

            for (let i = rowCount - 1; i >= 0; i--) {
                const model = this.collection.at(i);

                $list.prepend(
                    $(this.getRowContainerHtml(model.id))
                );

				logger.debug(`setup(): model → ${model}`);
                this.buildRow(i, model, view => {
                    view.render();
                });
            }
        });

        this.events['auxclick a[href][data-scope][data-id]'] = e => {
            const isCombination = e.button === 1 && (e.ctrlKey || e.metaKey);
			logger.debug(`setup(): isCombination → ${isCombination}`);

            if (!isCombination) {
                return;
            }

            const $target = $(e.currentTarget);

            const id = $target.attr('data-id');
			logger.debug(`setup(): id → ${id}`);
            const scope = $target.attr('data-scope');
			logger.debug(`setup(): scope → ${scope}`);

            e.preventDefault();
			logger.debug('<<< Exiting setup()');
            e.stopPropagation();

            this.actionQuickView({
                id: id,
                scope: scope,
            });
        };
    }

    getCellSelector(model, item) {
		logger.debug(`>>> Entering getCellSelector(model=${model},item=${item})`);
        const current = this.getSelector();
        const row = this.getRowSelector(model.id);
		logger.debug(`getCellSelector(model=${model},item=${item}): current → ${current}`);
		logger.debug(`getCellSelector(model=${model},item=${item}): row → ${row}`);

        if (item.field === 'right') {
		logger.debug(`<<< Exiting getCellSelector(model=${model},item=${item})`);
            return `${current} ${row} > .cell[data-name="${item.field}"]`;
        }

        return `${current} ${row} > .expanded-row > .cell[data-name="${item.field}"]`;
    }

    /**
     * @return {Promise}
     */
    showNewRecords() {
		logger.debug('>>> Entering showNewRecords()'); const _start = Date.now();
        if (this.isGroupingEnabled()) {
            return this.collection.fetch();
        }

		logger.info(`showNewRecords(): API call took ${Date.now() - _start} ms`);
		logger.debug('<<< Exiting showNewRecords()');
        return this.collection.fetchNew();
    }

    /**
     * @todo Preferences?
     * @private
     * @return {boolean}
     */
    isGroupingEnabled() {
		logger.debug('>>> Entering isGroupingEnabled()');
		logger.debug('<<< Exiting isGroupingEnabled()');
        return true;
    }
}

export default NotificationListRecordView;
