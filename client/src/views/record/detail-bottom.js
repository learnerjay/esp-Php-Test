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

/** @module views/record/detail-bottom */

import PanelsContainerRecordView from 'views/record/panels-container';
const logger = console;

/**
 * A detail-bottom record view.
 */
class DetailBottomRecordView extends PanelsContainerRecordView {

    /** @inheritDoc */
    template = 'record/bottom'

    /** @inheritDoc */
    mode = 'detail'
    streamPanel = true
    relationshipPanels = true
    readOnly = false
    portalLayoutDisabled = false
    name = 'bottom'

    /** @inheritDoc */
    setupPanels() {
		logger.info('>>> Entering setupPanels()');
        const scope = this.scope;

        this.panelList = this.getMetadata().get(['clientDefs', scope, 'bottomPanels', this.type]) ||
            this.panelList || [];

        this.panelList = [...this.panelList].map(item => {
            if ('reference' in item && item.reference) {
                // noinspection UnnecessaryLocalVariableJS
                /** @type {module:views/record/panels-container~panel} */
                const newItem = {
                    ...this.getMetadata().get(`app.clientRecord.panels.${item.reference}`),
                    ...item,
                };

				logger.info('<<< Exiting setupPanels()');
                return newItem;
            }

            return item;
        });

        this.panelList.forEach(item => {
            if ('index' in item) {
                return;
            }

            if ('order' in item) {
                item.index = item.order;
            }
        });

        if (this.streamPanel && this.getMetadata().get(['scopes', scope, 'stream'])) {
            this.setupStreamPanel();
        }
    }

    /**
     * Set up a stream panel.
     */
    setupStreamPanel() {
		logger.info('>>> Entering setupStreamPanel()');
        let streamAllowed = this.getAcl().checkModel(this.model, 'stream', true);

		logger.debug(`setupStreamPanel(): streamAllowed → ${streamAllowed}`);
        if (streamAllowed === null) {
            this.listenToOnce(this.model, 'sync', () => {
                streamAllowed = this.getAcl().checkModel(this.model, 'stream', true);

                if (streamAllowed) {
                    this.onPanelsReady(() => {
                        this.showPanel('stream', 'acl');
                    });
                }
            });
        }

        if (streamAllowed !== false) {
            this.panelList.push({
                name: 'stream',
                label: 'Stream',
                view: this.getMetadata().get(['clientDefs', this.scope, 'streamPanelView']) || 'views/stream/panel',
                sticked: false,
                hidden: !streamAllowed,
                index: 2,
            });

            if (!streamAllowed) {
                this.recordHelper.setPanelStateParam('stream', 'hiddenAclLocked', true);
				logger.info('<<< Exiting setupStreamPanel()');
            }
        }
    }

    init() {
		logger.info('>>> Entering init()');
        this.recordHelper = this.options.recordHelper;
        this.scope = this.entityType = this.model.name;

		logger.debug(`init(): this.recordHelper → ${this.recordHelper}`);
        this.readOnlyLocked = this.options.readOnlyLocked || this.readOnly;
        this.readOnly = this.options.readOnly || this.readOnly;
		logger.debug(`init(): this.scope → ${this.scope}`);
        this.inlineEditDisabled = this.options.inlineEditDisabled || this.inlineEditDisabled;

		logger.debug(`init(): this.readOnlyLocked → ${this.readOnlyLocked}`);
        this.portalLayoutDisabled = this.options.portalLayoutDisabled || this.portalLayoutDisabled;

		logger.debug(`init(): this.readOnly → ${this.readOnly}`);
        this.recordViewObject = this.options.recordViewObject;
		logger.debug(`init(): this.recordViewObject → ${this.recordViewObject}`);
    }

    setup() {
		logger.info('>>> Entering setup()');
        this.type = this.mode;

        if ('type' in this.options) {
            this.type = this.options.type;
			logger.debug(`setup(): this.type → ${this.type}`);
        }

        this.panelList = [];

		logger.debug(`setup(): this.panelList → ${this.panelList}`);
        this.setupInitial();

        this.setupPanels();

        this.wait(true);

        Promise.all([
            new Promise(resolve => {
                this.getHelper().layoutManager.get(
                    this.scope,
                    'bottomPanels' + Espo.Utils.upperCaseFirst(this.type),
                    (layoutData) => {
                        this.layoutData = layoutData;

						logger.debug(`setup(): this.layoutData → ${this.layoutData}`);
                        resolve();
                    }
                );
            })
        ]).then(() => {
            const panelNameList = [];

            this.panelList = this.panelList.filter(p => {
                panelNameList.push(p.name);

                if (p.aclScope) {
                    if (!this.getAcl().checkScope(p.aclScope)) {
                        return;
                    }
                }

                if (p.accessDataList) {
                    if (!Espo.Utils.checkAccessDataList(p.accessDataList, this.getAcl(), this.getUser())) {
                        return false;
                    }
                }

                return true;
            });

            if (this.relationshipPanels) {
                const linkDefs = (this.model.defs || {}).links || {};
				logger.debug(`setup(): linkDefs → ${linkDefs}`);

                if (this.layoutData) {
                    for (const name in this.layoutData) {
                        if (!linkDefs[name]) {
                            continue;
                        }

                        const p = this.layoutData[name];

                        if (!~panelNameList.indexOf(name) && !p.disabled) {
                            this.addRelationshipPanel(name, p);
                        }
                    }
                }
            }

            this.panelList = this.panelList.map((p) => {
                const item = Espo.Utils.clone(p);

                if (this.recordHelper.getPanelStateParam(p.name, 'hidden') !== null) {
					logger.debug(`setup(): item.actionsViewKey → ${item.actionsViewKey}`);
                    item.hidden = this.recordHelper.getPanelStateParam(p.name, 'hidden');
                }
                else {
                    this.recordHelper.setPanelStateParam(p.name, 'hidden', item.hidden || false);
                }

                return item;
            });

            this.panelList.forEach((item) => {
                item.actionsViewKey = item.name + 'Actions';
            });

            this.alterPanels();
            this.setupPanelsFinal();
            this.setupPanelViews();

            this.wait(false);
        });
		logger.info('<<< Exiting setup()');
    }

    /**
     * Set read-only.
     */
    setReadOnly() {
		logger.info('>>> Entering setReadOnly()');
        this.readOnly = true;
		logger.debug(`setReadOnly(): this.readOnly → ${this.readOnly}`);
    }

    /** @private */
    addRelationshipPanel(name, item) {
		logger.info(`>>> Entering addRelationshipPanel(name=${name},item=${item})`);
        const scope = this.scope;
        const scopesDefs = this.getMetadata().get('scopes') || {};
		logger.debug(`addRelationshipPanel(name=${name},item=${item}): scopesDefs → ${scopesDefs}`);

        let p;

        if (typeof item === 'string' || item instanceof String) {
            p = {name: item};
        }
        else {
            p = Espo.Utils.clone(item || {});
        }

		logger.debug(`addRelationshipPanel(name=${name},item=${item}): p → ${p}`);
		logger.debug(`addRelationshipPanel(name=${name},item=${item}): p.view → ${p.view}`);
        p.name = p.name || name;
		logger.debug(`addRelationshipPanel(name=${name},item=${item}): p.name → ${p.name}`);

        if (!p.name) {
            return;
        }

        if (typeof p.order === 'undefined') p.order = 5;

        name = p.name;

		logger.debug(`addRelationshipPanel(name=${name},item=${item}): name → ${name}`);
        const links = (this.model.defs || {}).links || {};
		logger.debug(`addRelationshipPanel(name=${name},item=${item}): links → ${links}`);

        if (!(name in links)) {
            return;
        }

        const foreignScope = links[name].entity;

        if ((scopesDefs[foreignScope] || {}).disabled) {
            return;
        }

        if (!this.getAcl().check(foreignScope, 'read')) {
            return;
        }

        let defs = this.getMetadata().get(['clientDefs', scope, 'relationshipPanels', name]) || {};

        defs = Espo.Utils.clone(defs);
		logger.debug(`addRelationshipPanel(name=${name},item=${item}): defs → ${defs}`);

        for (const i in defs) {
            if (i in p) {
                continue;
            }

            p[i] = defs[i];
        }

        if (!p.view) {
            p.view = 'views/record/panels/relationship';
        }

        if (this.recordHelper.getPanelStateParam(p.name, 'hidden') !== null) {
            p.hidden = this.recordHelper.getPanelStateParam(p.name, 'hidden');
        }
        else {
            this.recordHelper.setPanelStateParam(p.name, 'hidden', p.hidden || false);
        }

        this.panelList.push(p);
		logger.info(`<<< Exiting addRelationshipPanel(name=${name},item=${item})`);
    }
}

export default DetailBottomRecordView;
