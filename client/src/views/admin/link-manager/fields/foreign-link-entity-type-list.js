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

import ChecklistFieldView from 'views/fields/checklist';
const logger = console;

export default class extends ChecklistFieldView {

    setup() {
		logger.debug('>>> Entering setup()');
        this.params.translation = 'Global.scopeNames';

        super.setup();
		logger.debug('<<< Exiting setup()');
    }

    afterRender () {
		logger.debug('>>> Entering afterRender()');
        super.afterRender();

        this.controlOptionsAvailability();
		logger.debug('<<< Exiting afterRender()');
    }

    controlOptionsAvailability() {
		logger.debug('>>> Entering controlOptionsAvailability()');
        this.params.options.forEach(item => {
            const link = this.model.get('link');
			logger.debug(`controlOptionsAvailability(): link → ${link}`);
            const linkForeign = this.model.get('linkForeign');
			logger.debug(`controlOptionsAvailability(): linkForeign → ${linkForeign}`);
            const entityType = this.model.get('entity');
			logger.debug(`controlOptionsAvailability(): entityType → ${entityType}`);

            const linkDefs = this.getMetadata().get(['entityDefs', item, 'links']) || {};
			logger.debug(`controlOptionsAvailability(): linkDefs → ${linkDefs}`);

            let isFound = false;

            for (const i in linkDefs) {
                if (
                    linkDefs[i].foreign === link &&
                    !linkDefs[i].isCustom &&
                    linkDefs[i].entity === entityType
                ) {
                    isFound = true;
                } else if (i === linkForeign && linkDefs[i].type !== 'hasChildren') {
                    isFound = true;
                }
            }

            if (isFound) {
				logger.debug('<<< Exiting controlOptionsAvailability()');
                this.$el.find(`input[data-name="checklistItem-foreignLinkEntityTypeList-${item}"]`)
                    .attr('disabled', 'disabled');
            }
        });
    }
}
