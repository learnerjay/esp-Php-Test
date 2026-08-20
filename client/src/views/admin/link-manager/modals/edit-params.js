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
import Model from 'model';
import EditForModalRecordView from 'views/record/edit-for-modal';
import BoolFieldView from 'views/fields/bool';
const logger = console;

export default class LinkManagerEditParamsModalView extends ModalView {

    templateContent = `
        <div class="record no-side-margin">{{{record}}}</div>
    `

    /**
     * @private
     * @type {string}
     */
    type

    /**
     * @private
     * @type {string|null}
     */
    foreignType = null

    /**
     * @private
     * @type {string|null}
     */
    foreignEntityType

    /**
     * @param {{
     *     entityType: string,
     *     link: string,
     * }} props
     */
    constructor(props) {
        super();
		logger.debug(`>>> Entering constructor(props=${props})`);

        this.props = props;
		logger.debug(`constructor(props=${props}): this.props → ${this.props}`);
		logger.debug(`<<< Exiting constructor(props=${props})`);
    }

    setup() {
		logger.debug('>>> Entering setup()');
        this.headerText = this.translate('Parameters', 'labels', 'EntityManager') + ' · ' +
            this.translate(this.props.entityType, 'scopeNames') + ' · ' +
            this.translate(this.props.link, 'links', this.props.entityType);

        this.systemEntityTypeList = ['User', 'Team'];

        /** @type {{type: string, isCustom?: boolean, entity?: string, foreign?: string|null}} */
        const defs = this.getMetadata().get(`entityDefs.${this.props.entityType}.links.${this.props.link}`) || {};
		logger.debug(`setup(): defs → ${defs}`);
		logger.debug(`setup(): this.systemEntityTypeList → ${this.systemEntityTypeList}`);
        this.type = defs.type;

        const foreignEntityType = defs.entity ?? null;
		logger.debug(`setup(): this.type → ${this.type}`);
		logger.debug(`setup(): foreignEntityType → ${foreignEntityType}`);
        const foreign = defs.foreign;

        this.foreignEntityType = foreignEntityType;

		logger.debug(`setup(): this.foreignEntityType → ${this.foreignEntityType}`);
        if (foreignEntityType && foreign) {
            this.foreignType = this.getMetadata().get(`entityDefs.${foreignEntityType}.links.${foreign}.type`);
        }

        this.buttonList = [
            {
                name: 'save',
                style: 'danger',
                label: 'Save',
                onClick: () => this.save(),
            },
            {
                name: 'cancel',
                label: 'Cancel',
                onClick: () => this.close(),
            },
        ];
		const __log_start = Date.now();
		logger.info(`setup()=: save operation took ${Date.now() - __log_start} ms`);

        if (!defs.isCustom) {
            this.addDropdownItem({
                name: 'resetToDefault',
                text: this.translate('Reset to Default', 'labels', 'Admin'),
                onClick: () => this.resetToDefault(),
            });
        }

		logger.debug(`setup(): this.buttonList → ${this.buttonList}`);
        this.formModel = new Model(this.getParamsFromMetadata());

        this.recordView = new EditForModalRecordView({
            model: this.formModel,
            detailLayout: [
                {
                    rows: [
                        [
                            {
                                view: new BoolFieldView({
                                    name: 'readOnly',
                                    labelText: this.translate('readOnly', 'fields', 'Admin'),
                                    params: {
                                        tooltip: 'EntityManager.linkParamReadOnly',
                                    },
                                }),
                            },
                            false
                        ],
                        [
                            {
                                view: new BoolFieldView({
                                    name: 'cascadeRemoval',
                                    labelText: this.translate('cascadeRemoval', 'fields', 'Admin'),
                                    params: {
                                        tooltip: 'EntityManager.linkParamCascadeRemoval',
                                    },
                                }),
                            },
                            false
                        ]
                    ]
                }
            ]
        });

        this.assignView('record', this.recordView).then(() => {
            if (!this.hasReadOnly()) {
                this.recordView.hideField('readOnly');
                this.recordView.setFieldReadOnly('readOnly');
            }

            if (!this.hasCascadeRemoval()) {
                this.recordView.hideField('cascadeRemoval');
                this.recordView.setFieldReadOnly('cascadeRemoval');
				logger.debug('<<< Exiting setup()');
            }
        });
    }

    /**
     * @private
     * @return {boolean}
     */
    hasReadOnly() {
		logger.debug('>>> Entering hasReadOnly()');
		logger.debug('<<< Exiting hasReadOnly()');
        return ['hasMany', 'hasChildren'].includes(this.type);
    }

    /**
     * @private
     * @return {boolean}
     */
    hasCascadeRemoval() {
		logger.debug('>>> Entering hasCascadeRemoval()');
        if (!this.foreignEntityType) {
            return false;
        }

        if (
            !this.getMetadata().get(`scopes.${this.foreignEntityType}.object`) ||
            this.systemEntityTypeList.includes(this.foreignEntityType)
        ) {
		logger.debug('<<< Exiting hasCascadeRemoval()');
            return false;
        }

        return ['hasChildren', 'hasOne'].includes(this.type) ||
            (this.type === 'belongsTo' && this.foreignType === 'hasOne') ||
            (this.type === 'hasMany' && this.foreignType === 'belongsTo');
    }

    /**
     * @private
     * @return {Record}
     */
    getParamsFromMetadata() {
		logger.debug('>>> Entering getParamsFromMetadata()');
        /** @type {Record} */
        const defs = this.getMetadata().get(`entityDefs.${this.props.entityType}.links.${this.props.link}`) || {};

		logger.debug('<<< Exiting getParamsFromMetadata()');
        return {
            readOnly: defs.readOnly ?? false,
            cascadeRemoval: defs.cascadeRemoval ?? false,
        };
    }

    /**
     * @private
     */
    disableAllActionItems() {
		logger.debug('>>> Entering disableAllActionItems()');
        this.disableButton('save');
        this.hideActionItem('resetToDefault');
		logger.debug('<<< Exiting disableAllActionItems()');
    }

    /**
     * @private
     */
    enableAllActionItems() {
		logger.debug('>>> Entering enableAllActionItems()');
        this.enableButton('save');
        this.showActionItem('resetToDefault');
		logger.debug('<<< Exiting enableAllActionItems()');
    }

    /**
     * @private
     */
    async save() {
		logger.debug('>>> Entering save()');
        if (this.recordView.validate()) {
            return;
        }

        this.disableAllActionItems();
        Espo.Ui.notifyWait();

        const params = {};

        if (this.hasReadOnly()) {
            params.readOnly = this.formModel.attributes.readOnly;
        }

		logger.debug(`save(): params.readOnly → ${params.readOnly}`);
        if (this.hasCascadeRemoval()) {
            params.cascadeRemoval = this.formModel.attributes.cascadeRemoval;
        }

		logger.debug(`save(): params.cascadeRemoval → ${params.cascadeRemoval}`);
        try {
            await Espo.Ajax.postRequest('EntityManager/action/updateLinkParams', {
                entityType: this.props.entityType,
                link: this.props.link,
                params: params,
            });
        } catch (e) {
            this.enableAllActionItems();

            return;
        }

		logger.error('Exception in save():', e.message, e);
        await Promise.all([this.getMetadata().loadSkipCache()]);
        this.broadcastUpdate();

        this.close();

        Espo.Ui.success(this.translate('Saved'));
		logger.debug('<<< Exiting save()');
    }

    /**
     * @private
     */
    async resetToDefault() {
		logger.debug('>>> Entering resetToDefault()');
        this.disableAllActionItems();
        Espo.Ui.notifyWait();

        try {
            await Espo.Ajax.postRequest('EntityManager/action/resetLinkParamsToDefault', {
                entityType: this.props.entityType,
                link: this.props.link,
            });
        } catch (e) {
            this.enableAllActionItems();

            return;
        }

		logger.error('Exception in resetToDefault():', e.message, e);
        await Promise.all([this.getMetadata().loadSkipCache()]);
        this.broadcastUpdate();
        this.formModel.setMultiple(this.getParamsFromMetadata());
        this.enableAllActionItems();

        Espo.Ui.success(this.translate('Saved'));
		logger.debug('<<< Exiting resetToDefault()');
    }

    /**
     * @private
     */
    broadcastUpdate() {
		logger.debug('>>> Entering broadcastUpdate()');
        this.getHelper().broadcastChannel.postMessage('update:metadata');
		logger.debug('<<< Exiting broadcastUpdate()');
    }
}
