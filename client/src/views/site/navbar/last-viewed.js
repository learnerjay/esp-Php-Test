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

import SiteNavbarItemView from 'views/site/navbar/item';
import View from 'view';
import ListRecordView from 'views/record/list';
import WindowPanelHelper from 'helpers/site/window-panel-helper';
const logger = console;

// noinspection JSUnusedGlobalSymbols
export default class LastViewedSiteNavbarItemView extends SiteNavbarItemView {

    // language=Handlebars
    templateContent = `
        <a
            role="button"
            tabindex="0"
            data-action="showLastViewed"
            title="{{translate 'LastViewed' category='scopeNamesPlural'}}"
        ><span class="fas fa-clock-rotate-left fa-sm icon"></span></a>
        <div class="last-viewed-panel-container"></div>
    `

    /**
     * @private
     * @type {HTMLDivElement|null}
     */
    panelElement = null

    isAvailable() {
		logger.info('>>> Entering isAvailable()');
		logger.info('<<< Exiting isAvailable()');
        return !this.getConfig().get('actionHistoryDisabled');
    }

    setup() {
		logger.info('>>> Entering setup()');
        this.addActionHandler('showLastViewed', () => this.showPanel());

        this.onMouseUpBind = this.onMouseUp.bind(this);
        this.onClickBind = this.onClick.bind(this);
		logger.info('<<< Exiting setup()');
    }

    /**
     * @private
     */
    async showPanel() {
		logger.info('>>> Entering showPanel()');
        const container = this.element.querySelector('.last-viewed-panel-container');

		logger.debug(`showPanel(): container → ${container}`);
        if (!(container instanceof HTMLDivElement)) {
            this.panelElement = null;

			logger.debug(`showPanel(): this.panelElement → ${this.panelElement}`);
            throw Error("No last-viewed-panel-container container.");
        }

        const panel = document.createElement('div');
		logger.debug(`showPanel(): panel → ${panel}`);
        panel.id = 'last-viewed-panel';
		logger.debug(`showPanel(): panel.id → ${panel.id}`);

        this.panelElement = panel;

        container.append(panel);

        const view = new PanelView({
            onClose: () => this.closePanel(),
        });

		logger.debug(`showPanel(): view → ${view}`);
        await this.assignView('panel', view, '#last-viewed-panel');
        await view.render();

        new WindowPanelHelper(view);

        document.addEventListener('mouseup', this.onMouseUpBind);
        document.addEventListener('click', this.onClickBind);

        this.element.classList.add('open');

        await view.processFetch();
		logger.info('<<< Exiting showPanel()');
    }

    /**
     * @private
     */
    closePanel() {
		logger.info('>>> Entering closePanel()');
        if (this.hasView('panel')) {
            this.getView('panel').remove();
        }

        this.element.classList.remove('open');

        this.panelElement?.parentElement?.removeChild(this.panelElement);

        document.removeEventListener('mouseup', this.onMouseUpBind);
        document.removeEventListener('click', this.onClickBind);
		logger.info('<<< Exiting closePanel()');
    }

    /**
     * @param {MouseEvent} e
     * @private
     */
    onMouseUp(e) {
		logger.info(`>>> Entering onMouseUp(e=${e})`);
        if (e.button !== 0) {
            return;
        }

        const target = e.target;

        if (!(target instanceof HTMLElement)) {
            return;
        }

        if (
            this.panelElement === target ||
            this.panelElement.contains(target) ||
            target.classList.contains('modal') ||
            target.closest('.dialog.modal')
        ) {
		logger.info(`<<< Exiting onMouseUp(e=${e})`);
            return;
        }

        return this.closePanel();
    }

    /**
     * @param {MouseEvent} e
     * @private
     */
    onClick(e) {
		logger.info(`>>> Entering onClick(e=${e})`);
        const target = e.target;

        if (!(target instanceof HTMLAnchorElement)) {
            return;
        }

        if (
            target.dataset.action === 'showMore' ||
            target.dataset.action === 'showLastViewed'
        ) {
            return;
        }

        setTimeout(() => this.closePanel(), 100);
		logger.info(`<<< Exiting onClick(e=${e})`);
    }
}

class PanelView extends View {

    // language=Handlebars
    templateContent = `
        <div class="panel panel-default">
            <div class="panel-heading panel-heading-no-title">
            <div class="link-group">
                <a
                    role="button"
                    tabindex="0"
                    class="close-link"
                    data-action="closePanel"
                ><span class="fas fa-times"></span></a>
            </div>
            <a
                href="#LastViewed"
                class="text-solid"
            >{{translate 'LastViewed' category='scopeNamesPlural'}}</a>
            </div>
            <div class="panel-body">
                <div class="list-container">
                    <span class="text-soft fas fa-spinner fa-spin"></span>
                </div>
            </div>
        </div>
    `

    /**
     *
     * @param {{
     *     onClose: function(),
     * }} options
     */
    constructor(options) {
        super(options);
		logger.info(`>>> Entering constructor(options=${options})`);

        this.options = options;
		logger.debug(`constructor(options=${options}): this.options → ${this.options}`);
    }

    setup() {
        this.addActionHandler('closePanel', () => this.options.onClose());

        this.once('remove', () => {

        });
    }

    onRemove() {
		logger.info('>>> Entering onRemove()');
        this.collection?.abortLastFetch();
		logger.info('<<< Exiting onRemove()');
    }

    async processFetch() {
		logger.info('>>> Entering processFetch()');
        const collection = await this.getCollectionFactory().create('ActionHistoryRecord');
        collection.maxSize = this.getConfig().get('globalSearchMaxSize') ?? 10;
		logger.debug(`processFetch(): collection → ${collection}`);
        collection.url = 'LastViewed';
		logger.debug(`processFetch(): collection.url → ${collection.url}`);

        this.collection = collection;

		logger.debug(`processFetch(): this.collection → ${this.collection}`);
        await collection.fetch();

        const view = new ListRecordView({
            collection: collection,
            fullSelector: this.containerSelector + ' .list-container',
            selectable: false,
            checkboxes: false,
            massActionsDisabled: true,
            rowActionsView: false,
            checkAllResultDisabled: true,
            buttonsDisabled: true,
            headerDisabled: true,
            layoutName: 'listForLastViewed',
            layoutAclDisabled: true,
        });

		const _startApi_processFetch_217 = Date.now();
		logger.debug(`processFetch(): API call took ${Date.now() - _startApi_processFetch_217} ms`);
        await this.assignView('list', view, '.list-container');
        await view.render();
		logger.info('<<< Exiting processFetch()');
    }
}
