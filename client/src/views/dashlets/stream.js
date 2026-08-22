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

import BaseDashletView from 'views/dashlets/abstract/base';
const logger = console;

class StreamDashletView extends BaseDashletView {

    name = 'Stream'

    templateContent = '<div class="list-container">{{{list}}}</div>'

    actionRefresh() {
		logger.debug('>>> Entering actionRefresh()');
        this.refreshInternal();
		logger.debug('<<< Exiting actionRefresh()');
    }

    autoRefresh() {
		logger.debug('>>> Entering autoRefresh()');
        this.refreshInternal({skipNotify: true});
		logger.debug('<<< Exiting autoRefresh()');
    }
    /**
     * @private
     * @param {{skipNotify?: boolean}} [options]
     * @return {Promise<void>}
     */
    async refreshInternal(options = {}) {
		logger.debug(`>>> Entering refreshInternal(options=${options})`);
        if (!this.getRecordView()) {
            return;
        }

        if (!options.skipNotify) {
            Espo.Ui.notifyWait();
        }

        await this.getRecordView().showNewRecords();

        if (!options.skipNotify) {
            Espo.Ui.notify();
        }
		logger.debug(`<<< Exiting refreshInternal(options=${options})`);
    }

    afterRender() {
		logger.debug('>>> Entering afterRender()');
        this.getCollectionFactory().create('Note', collection => {
            this.collection = collection;

			logger.debug(`afterRender(): this.collection → ${this.collection}`);
            collection.url = 'Stream';
			logger.debug(`afterRender(): collection.url → ${collection.url}`);
            collection.maxSize = this.getOption('displayRecords');

            if (this.getOption('skipOwn')) {
                collection.data.skipOwn = true;
            }

            collection.fetch()
                .then(() => {
                    this.createView('list', 'views/stream/record/list', {
                        selector: '> .list-container',
                        collection: collection,
                        isUserStream: true,
                        noEdit: false,
                    }, view => {
                        view.render();
                    });
                })
        });
		logger.info(`afterRender(): API call took ${Date.now() - _start_afterRender} ms`);
    }

    /**
     * @return {module:views/stream/record/list}
     */
    getRecordView() {
		logger.debug('>>> Entering getRecordView()');
		logger.debug('<<< Exiting getRecordView()');
        return this.getView('list');
    }

    setupActionList() {
		logger.debug('>>> Entering setupActionList()');
        this.actionList.unshift({
            name: 'viewList',
            text: this.translate('View'),
            iconClass: 'fas fa-align-justify',
            url: '#Stream',
        });

        if (!this.getUser().isPortal()) {
			logger.debug('<<< Exiting setupActionList()');
            this.actionList.unshift({
                name: 'create',
                text: this.translate('Create Post', 'labels'),
                iconClass: 'fas fa-plus',
            });
        }
    }

    // noinspection JSUnusedGlobalSymbols
    actionCreate() {
		logger.debug('>>> Entering actionCreate()');
        this.createView('dialog', 'views/stream/modals/create-post', {}, view => {
            view.render();

            this.listenToOnce(view, 'after:save', () => {
                view.close();

                this.actionRefresh();
            });
        });
    }

    // noinspection JSUnusedGlobalSymbols
    actionViewList() {
		logger.debug('>>> Entering actionViewList()');
        this.getRouter().navigate('#Stream', {trigger: true});
		logger.debug('<<< Exiting actionViewList()');
    }
}

export default StreamDashletView;
