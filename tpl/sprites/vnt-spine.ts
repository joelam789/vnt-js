
export class SpriteSpine {

    prepareSpriteAsync(sprite, callback) {
		
		let spineConfig = sprite.components["spine"];
		
        sprite.game.lib("image").loadImageByType(spineConfig.png, 1, (imgObj: PIXI.TextureSource) => {
            if (!imgObj) {
                callback(null);
                return;
            }
            sprite.game.lib("json").loadString(spineConfig.atlas, (atlasObj) => {
                if (!atlasObj) {
                    callback(null);
                    return;
                }
                sprite.game.lib("json").loadJson(spineConfig.json, (jsonObj) => {
                    if (!jsonObj) {
                        callback(null);
                        return;
                    }

                    let rawSkeletonData = jsonObj; //your skeleton.json file here
                    let rawAtlasData = atlasObj; //your atlas file 

                    let spineAtlas = new spine.TextureAtlas(rawAtlasData);
                    for (let page of spineAtlas.pages) {
                        if (page.pma) imgObj.alphaMode = "premultiplied-alpha";
                        page.setTexture(spine.SpineTexture.from(imgObj));
                    }
        
                    let spineAtlasLoader = new spine.AtlasAttachmentLoader(spineAtlas);
                    let spineJsonParser = new spine.SkeletonJson(spineAtlasLoader);
        
                    let spineData = spineJsonParser.readSkeletonData(rawSkeletonData);
        
                    let spineSpr = new spine.Spine(spineData);
					
					let anima = spineConfig.animation;
        
                    if (spineData.findAnimation(anima)) {
                        spineSpr.state.setAnimation(0, anima, true);
                    }

                    callback(spineSpr);

                });
            
            });
        });
    }

}
