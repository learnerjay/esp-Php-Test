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

import StreamDefaultNoteRowActionsView from 'views/stream/record/row-actions/default';
const logger = console;

class StreamUpdateNoteRowActionsView extends StreamDefaultNoteRowActionsView {

    setup() {
		logger.debug('>>> Entering setup()');
        super.setup();

        this.addActionHandler('restore', () => this.actionRestore());
		logger.debug('<<< Exiting setup()');
    }

    getActionList() {
		logger.debug('>>> Entering getActionList()');
        const list = super.getActionList();

		logger.debug(`getActionList(): list → ${list}`);
        if (this.hasRestore()) {
            list.unshift({
                label: 'Restore',
                data: {id: this.model.id},
                action: 'restore',
            });
        }

		logger.debug('<<< Exiting getActionList()');
        return list;
    }

    hasRestore() {
		logger.debug('>>> Entering hasRestore()');
        if (this.options.listType !== 'listAuditLog') {
            return false;
        }

        const entityType = this.model.get('parentType');
		logger.debug(`hasRestore(): entityType → ${entityType}`);

        if (this.getMetadata().get(`clientDefs.${entityType}.editDisabled`)) {
            return false;
        }

        if (!this.getAcl().checkScope(entityType, 'edit')) {
            return false;
        }

        const fieldList = this.getFieldList();
		logger.debug(`hasRestore(): fieldList → ${fieldList}`);

        if (!fieldList.length) {
            return false;
        }

        for (const field of fieldList) {
            if (!this.getAcl().checkField(entityType, field, 'edit')) {
                return false;
            }
        }

		logger.debug('<<< Exiting hasRestore()');
        return true;
    }

    async actionRestore() {
		logger.debug('>>> Entering actionRestore()');
        await this.confirm({
            message: this.translate('confirmRestoreFromAudit', 'messages'),
            confirmText: this.translate('Proceed'),
        });

        const entityType = this.model.get('parentType');
		logger.debug(`actionRestore(): entityType → ${entityType}`);
        const entityId = this.model.get('parentId');

        this.getRouter().dispatch(entityType, 'edit', {
            id: entityId,
            attributes: this.getPreviousAttributes(),
            highlightFieldList: this.getFieldList(),
        });

		logger.debug(`actionRestore(): entityId → ${entityId}`);
        this.getRouter().navigate(`#${entityType}/edit/${entityId}`, {trigger: false});
		logger.debug('<<< Exiting actionRestore()');
    }

    /**
     * @return {string[]}
     */
    getFieldList() {
		logger.debug('>>> Entering getFieldList()');
        const data = /** @type {Record} */ this.model.get('data') || {};

		logger.debug(`getFieldList(): data → ${data}`);
		logger.debug('<<< Exiting getFieldList()');
        return /** @type {string[]} */data.fields || [];
    }

    /**
     * @return {Record}
     */
    getPreviousAttributes() {
		logger.debug('>>> Entering getPreviousAttributes()');
        const data = /** @type {Record} */ this.model.get('data') || {};
        const attributes = /** @type {Record} */data.attributes || {};
		logger.debug(`getPreviousAttributes(): data → ${data}`);

		logger.debug('<<< Exiting getPreviousAttributes()');
        return attributes.was || {};
    }
}

export default StreamUpdateNoteRowActionsView;
