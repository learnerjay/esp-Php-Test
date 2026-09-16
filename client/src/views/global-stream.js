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
import StreamListView from 'views/stream/record/list';
import SearchView from 'views/record/search';
import SearchManager from 'search-manager';
const logger = console;

class GlobalStreamView extends View {

    // language=Handlebars
    templateContent = `
        <div class="page-header">
            <div class="row">
                <div class="col-sm-7 col-xs-5">
                    <h3>
                        <span
                            data-action="fullRefresh"
                            style="user-select: none; cursor: pointer"
                        >{{translate 'GlobalStream' category='scopeNames'}}</span>
                    </h3>
                </div>
                <div class="col-sm-5 col-xs-7"></div>
            </div>
        </div>
        <div class="search-container">{{{search}}}</div>
        <div class="row">
            <div class="col-md-8">
                <div class="list-container list-container-panel">{{{list}}}</div>
            </div>
        </div>
    `

    collection

    setup() {
		logger.info('>>> Entering setup()');
        this.wait(
            (async () => {
                this.collection = await this.getCollectionFactory().create('Note');

                this.collection.url = 'GlobalStream';
                this.collection.maxSize = this.getConfig().get('recordsPerPage');
                this.collection.paginationByNumber = true;

                this.setupSearchManager();
                await this.createSearchView();
            })()
        );

        this.addActionHandler('fullRefresh', () => this.actionFullRefresh());
		logger.info('<<< Exiting setup()');
    }

    setupSearchManager() {
		logger.info('>>> Entering setupSearchManager()');
        const searchManager = new SearchManager(this.collection);

		logger.debug(`setupSearchManager(): searchManager → ${searchManager}`);
        searchManager.loadStored();

        this.collection.where = searchManager.getWhere();
        this.searchManager = searchManager;
		logger.debug(`setupSearchManager(): this.searchManager → ${this.searchManager}`);
    }

    createSearchView() {
		logger.info('>>> Entering createSearchView()');
        this.searchView = new SearchView({
            collection: this.collection,
            searchManager: this.searchManager,
            isWide: true,
            filtersLayoutName: 'filtersGlobal',
        });

		logger.info('<<< Exiting createSearchView()');
        return this.assignView('search', this.searchView, '.search-container');
    }

    afterRender() {
		logger.info('>>> Entering afterRender()');
        if (!this.listView) {
            this.fetchAndRender();
			logger.info('<<< Exiting afterRender()');
        }
    }

    fetchAndRender() {
		logger.info('>>> Entering fetchAndRender()');
        Espo.Ui.notifyWait();

		const _start_fetchAndRender_104 = Date.now();
        this.collection.fetch()
            .then(() => {
                this.listView = new StreamListView({
                    collection: this.collection,
                    isUserStream: true,
                });

				logger.debug(`fetchAndRender(): API call took ${Date.now() - _start_fetchAndRender_104} ms`);
                this.assignView('list', this.listView, '.list-container')
                    .then(() => {
                        Espo.Ui.notify(false);

                        this.listView.render();
                    });
            });
    }

    /**
     * @private
     */
    async actionFullRefresh() {
		logger.info('>>> Entering actionFullRefresh()');
        Espo.Ui.notifyWait();

		const _start_actionFullRefresh_126 = Date.now();
        await this.collection.fetch();

		logger.debug(`actionFullRefresh(): API call took ${Date.now() - _start_actionFullRefresh_126} ms`);
        Espo.Ui.notify();
		logger.info('<<< Exiting actionFullRefresh()');
    }
}

export default GlobalStreamView;
