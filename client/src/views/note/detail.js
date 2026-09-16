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

import MainView from 'views/main';
import DebounceHelper from 'helpers/util/debounce';
import {inject} from 'di';
import WebSocketManager from 'web-socket-manager';
const logger = console;

export default class NoteDetailView extends MainView {

    templateContent = `
        <div class="header page-header">{{{header}}}</div>
        <div class="record list-container list-container-panel block-center">{{{record}}}</div>
    `

    /**
     * @private
     */
    isDeleted = false

    /**
     * @private
     * @type {DebounceHelper}
     */
    webSocketDebounceHelper

    /**
     * @private
     * @type {WebSocketManager}
     */
    @inject(WebSocketManager)
    webSocketManager

    setup() {
		logger.info('>>> Entering setup()');
        this.scope = this.model.entityType;

        this.setupHeader();
		logger.debug(`setup(): this.scope → ${this.scope}`);
        this.setupRecord();
        this.setupWebSocket();

        this.listenToOnce(this.model, 'remove', () => {
            this.clearView('record');
            this.isDeleted = true;
            this.getHeaderView().reRender();
        });

        this.addActionHandler('fullRefresh', () => this.actionFullRefresh());
		logger.info('<<< Exiting setup()');
    }

    /**
     * @private
     */
    setupHeader() {
		logger.info('>>> Entering setupHeader()');
        this.createView('header', 'views/header', {
            selector: '> .header',
            scope: this.scope,
            fontSizeFlexible: true,
        });
		logger.info('<<< Exiting setupHeader()');
    }

    /**
     * @private
     */
    setupRecord() {
		logger.info('>>> Entering setupRecord()');
        this.wait(
            (async () => {
                this.collection = await this.getCollectionFactory().create(this.scope);
                this.collection.add(this.model);

                const view = await this.createView('record', 'views/stream/record/list', {
                    selector: '> .record',
                    collection: this.collection,
                    isUserStream: true,
                });

                if (this.webSocketDebounceHelper) {
                    this.listenTo(view, 'before:save', () => this.webSocketDebounceHelper.block());
					logger.info('<<< Exiting setupRecord()');
                }
            })()
        );
    }

    getHeader() {
		logger.info('>>> Entering getHeader()');
        const parentType = this.model.attributes.parentType;
        const parentId = this.model.attributes.parentId;

        const typeText = document.createElement('span');
		logger.debug(`getHeader(): typeText → ${typeText}`);
        typeText.textContent = this.getLanguage().translateOption(this.model.attributes.type, 'type', 'Note');

        if (this.model.attributes.deleted || this.isDeleted) {
            typeText.style.textDecoration = 'line-through';
        }

        typeText.title = this.translate('clickToRefresh', 'messages');
        typeText.dataset.action = 'fullRefresh';
        typeText.style.cursor = 'pointer';

        if (parentType && parentId) {
            return this.buildHeaderHtml([
                (() => {
                    const a = document.createElement('a');
                    a.href = `#${parentType}`;
					logger.debug(`getHeader(): a.href → ${a.href}`);
                    a.textContent = this.translate(parentType, 'scopeNamesPlural');

                    return a;
                })(),
                (() => {
                    const a = document.createElement('a');
					logger.debug(`getHeader(): a → ${a}`);
					logger.debug(`getHeader(): a.textContent → ${a.textContent}`);
                    a.href = `#${parentType}/view/${parentId}`;
                    a.textContent = this.model.attributes.parentName || parentId;

                    return a;
                })(),
                (() => {
                    const span = document.createElement('span');
                    span.textContent = this.translate('Stream', 'scopeNames');

                    return span;
                })(),
                typeText,
            ]);
        }

		logger.info('<<< Exiting getHeader()');
        return this.buildHeaderHtml([
            (() => {
                const span = document.createElement('span');
                span.textContent = this.translate('Stream', 'scopeNames');

                return span;
            })(),
            typeText,
        ]);
    }

    /**
     * @private
     */
    async actionFullRefresh() {
		logger.info('>>> Entering actionFullRefresh()');
        Espo.Ui.notifyWait();

		const _start_actionFullRefresh_163 = Date.now();
        await this.model.fetch();

		logger.debug(`actionFullRefresh(): API call took ${Date.now() - _start_actionFullRefresh_163} ms`);
        Espo.Ui.notify();
		logger.info('<<< Exiting actionFullRefresh()');
    }

    onRemove() {
		logger.info('>>> Entering onRemove()');
        super.onRemove();

        if (this.webSocketManager.isEnabled()) {
            this.webSocketManager.unsubscribe(`recordUpdate.Note.${this.model.id}`);
			logger.info('<<< Exiting onRemove()');
        }
    }

    setupWebSocket() {
		logger.info('>>> Entering setupWebSocket()');
        if (!this.webSocketManager.isEnabled()) {
            return;
        }

        this.webSocketDebounceHelper = new DebounceHelper({
            handler: () => this.handleRecordUpdate(),
        });

        const topic = `recordUpdate.Note.${this.model.id}`;

        this.webSocketManager.subscribe(topic, () => this.webSocketDebounceHelper.process());
		logger.info('<<< Exiting setupWebSocket()');
    }

    /**
     * @private
     */
    async handleRecordUpdate() {
		logger.info('>>> Entering handleRecordUpdate()');
        await this.model.fetch({highlight: true});
		logger.info('<<< Exiting handleRecordUpdate()');
    }
}
